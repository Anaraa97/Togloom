// _shared/auth.ts
//
// Every Edge Function must call authenticateRequest() first. Never trust
// a user id, host flag, or player id that arrives in the request body —
// only what's derived here from the verified JWT + a DB lookup.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { supabaseAdmin } from "./supabaseAdmin.ts";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

/**
 * Verifies the caller's JWT (from the Authorization header) against
 * Supabase Auth and returns their user id. Uses an anon-key client
 * scoped to the incoming request so RLS/JWT validation happens exactly
 * as it would for the real client — we don't just decode the token
 * ourselves.
 */
export async function authenticateRequest(req: Request): Promise<{ userId: string }> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new AuthError("Missing Authorization header");
  }
  const jwt = authHeader.replace("Bearer ", "");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
  const scoped = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data, error } = await scoped.auth.getUser(jwt);
  if (error || !data?.user) {
    throw new AuthError("Invalid or expired session");
  }
  return { userId: data.user.id };
}

/**
 * Looks up the caller's game_players row for a lobby using the SERVICE
 * ROLE (bypassing RLS deliberately, since this is the trusted server-side
 * membership check other logic depends on).
 */
export async function requireLobbyMembership(lobbyId: string, userId: string) {
  const { data, error } = await supabaseAdmin
    .from("game_players")
    .select("id, is_alive, user_id, lobby_id")
    .eq("lobby_id", lobbyId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new AuthError("You are not a member of this lobby", 403);
  return data as { id: string; is_alive: boolean; user_id: string; lobby_id: string };
}

/**
 * Confirms the caller is the lobby's host, using the server-stored
 * host_id — never a client-supplied flag.
 */
export async function requireHost(lobbyId: string, userId: string) {
  const { data, error } = await supabaseAdmin
    .from("public_lobbies")
    .select("id, host_id, status")
    .eq("id", lobbyId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new AuthError("Lobby not found", 404);
  if (data.host_id !== userId) {
    throw new AuthError("Only the host can perform this action", 403);
  }
  return data as { id: string; host_id: string; status: string };
}
