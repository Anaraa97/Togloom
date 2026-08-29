// supabase/functions/submit_action/index.ts
//
// The only way a client can affect game state. Performs, in order:
//   1. Authenticate user (verified JWT)
//   2. Verify lobby membership
//   3. Load current session (public state + version) AND secret state
//      (game_session_secrets — roles, in-progress night targets), then
//      merge them into the combined GameState the engine expects.
//   4. Validate the action payload shape
//   5. Run the action through the game engine (phase/role/alive/duplicate
//      checks happen inside the engine itself, via EngineError)
//   6. Split the resulting state back into public/secret halves and
//      persist EVERYTHING (session, secrets, events, player alive/score,
//      role alive, vote audit, lobby status) atomically via the
//      apply_game_outcome Postgres function — a single transaction, gated
//      by an optimistic-concurrency version check AND idempotent on the
//      client-supplied requestId, so a retry after a network hiccup
//      returns the original result instead of double-applying or
//      spuriously conflicting.
//
// Realtime picks up the new game_events/game_sessions rows via Postgres
// Changes and broadcasts to subscribed clients automatically.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { authenticateRequest, requireLobbyMembership, AuthError } from "../_shared/auth.ts";
import { applyAction } from "../_shared/engine/engine.ts";
import { GameAction, GameState, EngineError } from "../_shared/engine/types.ts";
import {
  splitStateForPersistence,
  buildGameState,
  eventsToRpcArray,
  playersToRpcArray,
  deadPlayerIds,
  requireStringField,
} from "../_shared/engine/persistHelpers.ts";

interface SubmitActionBody {
  lobbyId: string;
  action: string; // e.g. 'CAST_VOTE'
  payload?: Record<string, unknown>;
  requestId?: string; // client-generated idempotency key; strongly recommended
}

const ACTIONS_WITH_TARGET = new Set([
  "MAFIA_CHOOSE_TARGET",
  "DETECTIVE_INVESTIGATE",
  "DOCTOR_PROTECT",
  "CAST_VOTE",
]);

interface RpcResponse {
  status: "ok" | "conflict" | "error";
  phase?: string;
  message?: string;
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const { userId } = await authenticateRequest(req);
    const body = (await req.json()) as SubmitActionBody;

    if (!body?.lobbyId || !body?.action) {
      return json({ error: "lobbyId and action are required" }, 400);
    }
    if (typeof body.lobbyId !== "string" || typeof body.action !== "string") {
      return json({ error: "lobbyId and action must be strings" }, 400);
    }

    const payload = body.payload ?? {};
    if (ACTIONS_WITH_TARGET.has(body.action)) {
      requireStringField(payload, "targetId");
    }

    // A client SHOULD supply a stable requestId per logical attempt (and
    // reuse it verbatim on retry). If omitted, we generate one, but then
    // a retry of a dropped request loses the idempotency guarantee —
    // client SDKs should always set this.
    const requestId =
      typeof body.requestId === "string" && body.requestId.length > 0
        ? body.requestId
        : crypto.randomUUID();

    const membership = await requireLobbyMembership(body.lobbyId, userId);

    const [{ data: lobby, error: lobbyErr }, { data: session, error: sessionErr }, { data: secrets }] =
      await Promise.all([
        supabaseAdmin
          .from("public_lobbies")
          .select("id, game_type, status")
          .eq("id", body.lobbyId)
          .single(),
        supabaseAdmin
          .from("game_sessions")
          .select("phase, round, state, version")
          .eq("lobby_id", body.lobbyId)
          .single(),
        supabaseAdmin
          .from("game_session_secrets")
          .select("secret_data")
          .eq("lobby_id", body.lobbyId)
          .maybeSingle(),
      ]);

    if (lobbyErr || !lobby) return json({ error: "Lobby not found" }, 404);
    if (sessionErr || !session) return json({ error: "Game session not found" }, 404);
    if (lobby.status !== "in_progress") {
      return json({ error: "Game is not in progress" }, 409);
    }

    const expectedVersion: number = session.version;
    const publicState = (session.state as Record<string, unknown>) ?? {};
    const secretState = (secrets?.secret_data as Record<string, unknown>) ?? {};

    const state: GameState = buildGameState(
      body.lobbyId,
      session.phase,
      session.round,
      [], // players are loaded separately below, filled in before use
      publicState,
      secretState
    );

    const { data: playerRows, error: playersErr } = await supabaseAdmin
      .from("game_players")
      .select("id, user_id, is_alive, score, team")
      .eq("lobby_id", body.lobbyId);
    if (playersErr) throw new Error(playersErr.message);

    state.players = (playerRows ?? []).map((p) => ({
      id: p.id,
      userId: p.user_id,
      isAlive: p.is_alive,
      score: p.score,
      team: p.team,
    }));

    // action.playerId is ALWAYS derived from the authenticated membership
    // row looked up server-side above — never from the request body, so a
    // client cannot act as another player.
    const action: GameAction = {
      type: body.action,
      playerId: membership.id,
      payload,
    };

    const outcome = applyAction(lobby.game_type, state, action);
    const { publicState: newPublicState, secretState: newSecretState } = splitStateForPersistence(
      lobby.game_type,
      outcome.state.data
    );

    const castVote =
      action.type === "CAST_VOTE"
        ? { voter_id: action.playerId, target_id: String(action.payload.targetId) }
        : null;

    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc("apply_game_outcome", {
      p_lobby_id: body.lobbyId,
      p_request_id: requestId,
      p_expected_version: expectedVersion,
      p_new_phase: outcome.state.phase,
      p_new_round: outcome.state.round,
      p_public_state: newPublicState,
      p_secret_state: newSecretState,
      p_events: eventsToRpcArray(outcome.events),
      p_player_updates: playersToRpcArray(outcome.state.players),
      p_dead_role_player_ids: deadPlayerIds(outcome.state.players),
      p_vote: castVote,
      p_game_ended: !!outcome.result,
    });

    if (rpcError) {
      console.error("apply_game_outcome RPC error:", rpcError.message);
      return json({ error: "Internal server error" }, 500);
    }

    const rpcResponse = rpcData as RpcResponse;

    if (rpcResponse.status === "conflict") {
      return json(
        { error: "Game state changed concurrently, please retry", code: "CONFLICT" },
        409
      );
    }
    if (rpcResponse.status === "error") {
      console.error("apply_game_outcome reported an internal error for lobby", body.lobbyId);
      return json({ error: "Internal server error" }, 500);
    }

    // Return only events the calling player is authorized to see, so the
    // synchronous response never leaks secret info even before Realtime
    // delivers the RLS-filtered rows.
    const visibleEvents = outcome.events.filter((e) => {
      if (e.visibility.kind === "public") return true;
      if (e.visibility.kind === "player") return e.visibility.playerId === membership.id;
      if (e.visibility.kind === "role") {
        const role = (outcome.state.data as { roles?: Record<string, string> }).roles?.[
          membership.id
        ];
        return role === e.visibility.role;
      }
      return false;
    });

    return json({ ok: true, events: visibleEvents, phase: rpcResponse.phase });
  } catch (err) {
    if (err instanceof AuthError) return json({ error: err.message }, err.status);
    if (err instanceof EngineError) return json({ error: err.message, code: err.code }, 422);
    console.error(err);
    return json({ error: "Internal server error" }, 500);
  }
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
