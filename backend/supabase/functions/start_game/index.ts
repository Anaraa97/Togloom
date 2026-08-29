// supabase/functions/start_game/index.ts
//
// Host-only. Validates player count, assigns roles via the engine, and
// atomically claims the lobby + writes session/secrets/events/roles via
// the start_game_session Postgres function — a single transaction, so a
// mid-way failure (e.g. role insert fails) can never leave the lobby
// marked in_progress with no session/roles written.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { authenticateRequest, requireHost, AuthError } from "../_shared/auth.ts";
import { initializeGame } from "../_shared/engine/engine.ts";
import { EngineError } from "../_shared/engine/types.ts";
import { splitStateForPersistence, eventsToRpcArray } from "../_shared/engine/persistHelpers.ts";

interface StartGameBody {
  lobbyId: string;
}

interface RpcResponse {
  status: "ok" | "conflict" | "error";
  phase?: string;
  message?: string;
}

serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { userId } = await authenticateRequest(req);
    const body = (await req.json()) as StartGameBody;
    if (!body?.lobbyId || typeof body.lobbyId !== "string") {
      return json({ error: "lobbyId is required" }, 400);
    }

    await requireHost(body.lobbyId, userId); // throws if not host or lobby not found

    const { data: fullLobby, error: lobbyErr } = await supabaseAdmin
      .from("public_lobbies")
      .select("game_type, min_players, max_players, status")
      .eq("id", body.lobbyId)
      .single();
    if (lobbyErr || !fullLobby) return json({ error: "Lobby not found" }, 404);
    if (fullLobby.status !== "lobby") {
      return json({ error: "Game has already started or finished" }, 409);
    }

    const { data: players, error: playersErr } = await supabaseAdmin
      .from("game_players")
      .select("id, user_id")
      .eq("lobby_id", body.lobbyId);

    if (playersErr) throw new Error(playersErr.message);
    if (!players || players.length < (fullLobby.min_players ?? 5)) {
      return json({ error: `Need at least ${fullLobby.min_players ?? 5} players to start` }, 400);
    }
    if (players.length > (fullLobby.max_players ?? 12)) {
      return json({ error: "Too many players for this lobby's configuration" }, 400);
    }

    const enginePlayers = players.map((p) => ({
      id: p.id,
      userId: p.user_id,
      isAlive: true,
      score: 0,
      team: null,
    }));

    const { state, events, phases } = initializeGame(fullLobby.game_type, body.lobbyId, enginePlayers);
    const { publicState, secretState } = splitStateForPersistence(fullLobby.game_type, state.data);

    const roleAssignments = Object.entries(
      (state.data as { roles: Record<string, string> }).roles
    ).map(([playerId, role]) => ({ player_id: playerId, role }));

    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc("start_game_session", {
      p_lobby_id: body.lobbyId,
      p_new_phase: state.phase,
      p_new_round: state.round,
      p_public_state: publicState,
      p_secret_state: secretState,
      p_events: eventsToRpcArray(events),
      p_role_assignments: roleAssignments,
    });

    if (rpcError) {
      console.error("start_game_session RPC error:", rpcError.message);
      return json({ error: "Internal server error" }, 500);
    }

    const rpcResponse = rpcData as RpcResponse;
    if (rpcResponse.status === "conflict") {
      return json({ error: "Game has already started or finished" }, 409);
    }
    if (rpcResponse.status === "error") {
      console.error("start_game_session reported an internal error for lobby", body.lobbyId);
      return json({ error: "Internal server error" }, 500);
    }

    return json({ ok: true, phase: rpcResponse.phase, phases: phases.map((p) => p.name) });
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
