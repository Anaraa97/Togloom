// supabase/functions/create_lobby/index.ts
//
// Creates a lobby and its owning host row. host_id is always the
// authenticated caller — never trusted from the request body.

import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { authenticateRequest, AuthError } from "../_shared/auth.ts";

interface CreateLobbyBody {
  category: "popular" | "ai";
  visibility: "public" | "private";
  gameType: string;
  maxPlayers?: number;
  minPlayers?: number;
}

serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { userId } = await authenticateRequest(req);
    const body = (await req.json()) as CreateLobbyBody;

    if (!body?.category || !body?.visibility || !body?.gameType) {
      return json({ error: "category, visibility, and gameType are required" }, 400);
    }

    let joinCode: string | null = null;
    if (body.visibility === "private") {
      joinCode = await generateUniqueJoinCode();
    }

    const { data: lobby, error: lobbyErr } = await supabaseAdmin
      .from("public_lobbies")
      .insert({
        host_id: userId,
        category: body.category,
        visibility: body.visibility,
        game_type: body.gameType,
        join_code: joinCode,
        max_players: body.maxPlayers ?? 12,
        min_players: body.minPlayers ?? 5,
        status: "lobby",
      })
      .select()
      .single();

    if (lobbyErr || !lobby) {
      console.error(lobbyErr);
      return json({ error: "Failed to create lobby" }, 500);
    }

    // Host automatically joins as the first player.
    const { error: playerErr } = await supabaseAdmin.from("game_players").insert({
      lobby_id: lobby.id,
      user_id: userId,
      ready: false,
    });
    if (playerErr) {
      console.error(playerErr);
      return json({ error: "Failed to add host as player" }, 500);
    }

    // Empty session row so game_sessions always exists once a lobby does.
    await supabaseAdmin.from("game_sessions").insert({
      lobby_id: lobby.id,
      phase: "LOBBY",
      round: 0,
      state: {},
    });

    return json({ ok: true, lobby });
  } catch (err) {
    if (err instanceof AuthError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: "Internal server error" }, 500);
  }
});

async function generateUniqueJoinCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabaseAdmin.rpc("generate_join_code");
    if (error) throw new Error(error.message);
    const code = data as string;

    const { data: existing } = await supabaseAdmin
      .from("public_lobbies")
      .select("id")
      .eq("join_code", code)
      .maybeSingle();

    if (!existing) return code;
  }
  throw new Error("Could not generate a unique join code, please retry");
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
