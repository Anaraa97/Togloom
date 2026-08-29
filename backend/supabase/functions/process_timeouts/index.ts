// supabase/functions/process_timeouts/index.ts
//
// Meant to be invoked on a schedule (pg_cron -> pg_net, or an external
// cron hitting this URL every ~5-10s) rather than by clients. Finds any
// in_progress lobby whose phase_ends_at has passed and resolves the
// timeout server-side, so the game progresses even if every client's
// browser tab is asleep/backgrounded.
//
// Idempotency / concurrency: uses the SAME apply_game_outcome RPC as
// submit_action, with a request_id deterministically derived from
// (lobby_id, round, phase) — NOT randomly generated. That means if two
// overlapping cron invocations both pick up the same expired phase, they
// compute the identical request_id, and the RPC's idempotency ledger
// guarantees only the first actually applies; the second gets back the
// exact same cached response instead of reprocessing. The RPC's version
// check (row-locked) is a second, independent layer of protection on top
// of that, and also correctly rejects the timeout if a player action
// already resolved the phase in the meantime (e.g. the last vote came in
// right as the timer expired).
//
// This function should be locked down (only callable with CRON_SECRET,
// or invoked only via Supabase's cron integration) — do not expose it as
// a public endpoint client apps can call directly.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { applyPhaseTimeout } from "../_shared/engine/engine.ts";
import { GameState } from "../_shared/engine/types.ts";
import {
  splitStateForPersistence,
  buildGameState,
  eventsToRpcArray,
  playersToRpcArray,
  deadPlayerIds,
} from "../_shared/engine/persistHelpers.ts";

const CRON_SECRET = Deno.env.get("CRON_SECRET");

interface RpcResponse {
  status: "ok" | "conflict" | "error";
  phase?: string;
  message?: string;
}

serve(async (req: Request) => {
  if (CRON_SECRET && req.headers.get("x-cron-secret") !== CRON_SECRET) {
    return json({ error: "Unauthorized" }, 401);
  }

  const nowIso = new Date().toISOString();

  const { data: expired, error } = await supabaseAdmin
    .from("game_sessions")
    .select("lobby_id, phase, round, state, version, public_lobbies!inner(game_type, status)")
    .lte("phase_ends_at", nowIso)
    .eq("public_lobbies.status", "in_progress");

  if (error) {
    console.error(error);
    return json({ error: error.message }, 500);
  }

  const results: Record<string, string> = {};

  for (const row of expired ?? []) {
    try {
      const gameType = (row as unknown as { public_lobbies: { game_type: string } })
        .public_lobbies.game_type;
      const expectedVersion = row.version as number;

      const { data: secrets } = await supabaseAdmin
        .from("game_session_secrets")
        .select("secret_data")
        .eq("lobby_id", row.lobby_id)
        .maybeSingle();

      const { data: playerRows } = await supabaseAdmin
        .from("game_players")
        .select("id, user_id, is_alive, score, team")
        .eq("lobby_id", row.lobby_id);

      const players = (playerRows ?? []).map((p) => ({
        id: p.id,
        userId: p.user_id,
        isAlive: p.is_alive,
        score: p.score,
        team: p.team,
      }));

      const state: GameState = buildGameState(
        row.lobby_id,
        row.phase,
        row.round,
        players,
        (row.state as Record<string, unknown>) ?? {},
        (secrets?.secret_data as Record<string, unknown>) ?? {}
      );

      const outcome = applyPhaseTimeout(gameType, state);
      const { publicState, secretState } = splitStateForPersistence(gameType, outcome.state.data);

      // Deterministic per phase-instance — see file header for why this
      // alone gives idempotency across overlapping cron workers.
      const requestId = `timeout:${row.lobby_id}:${row.round}:${row.phase}`;

      const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc("apply_game_outcome", {
        p_lobby_id: row.lobby_id,
        p_request_id: requestId,
        p_expected_version: expectedVersion,
        p_new_phase: outcome.state.phase,
        p_new_round: outcome.state.round,
        p_public_state: publicState,
        p_secret_state: secretState,
        p_events: eventsToRpcArray(outcome.events),
        p_player_updates: playersToRpcArray(outcome.state.players),
        p_dead_role_player_ids: deadPlayerIds(outcome.state.players),
        p_vote: null,
        p_game_ended: !!outcome.result,
      });

      if (rpcError) {
        console.error(`apply_game_outcome RPC error for lobby ${row.lobby_id}:`, rpcError.message);
        results[row.lobby_id] = "error";
        continue;
      }

      const rpcResponse = rpcData as RpcResponse;
      if (rpcResponse.status === "conflict") {
        results[row.lobby_id] = "skipped_already_processed";
      } else if (rpcResponse.status === "error") {
        results[row.lobby_id] = "error";
      } else {
        results[row.lobby_id] = "processed";
      }
    } catch (err) {
      console.error(`Failed to process timeout for lobby ${row.lobby_id}`, err);
      results[row.lobby_id] = "error";
    }
  }

  return json({ ok: true, processed: results });
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
