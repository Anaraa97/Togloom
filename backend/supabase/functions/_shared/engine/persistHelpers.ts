// _shared/engine/persistHelpers.ts
//
// Small, pure, unit-testable helpers extracted from submit_action /
// start_game / process_timeouts so phase-duration lookup has exactly one
// source of truth (the GameDefinition itself, via getPhaseDuration) and
// event-visibility mapping isn't duplicated three times.

import { GameEvent, EngineError, GameState } from "./types.ts";
import { getPhaseDuration, getGameDefinition } from "./engine.ts";

export function visibilityToColumn(v: GameEvent["visibility"]): string {
  if (v.kind === "public") return "public";
  if (v.kind === "role") return `role:${v.role}`;
  return `player:${v.playerId}`;
}

export interface PhaseTiming {
  phaseStartedAt: string;
  phaseDurationSeconds: number | null;
  phaseEndsAt: string | null;
}

/** Pure function: given a game type/phase and "now", compute the timing
 * fields to persist on game_sessions. Always derives duration from the
 * authoritative GameDefinition.phases list — never a hand-maintained copy. */
export function computePhaseTiming(gameType: string, phase: string, now: Date): PhaseTiming {
  const duration = getPhaseDuration(gameType, phase);
  const phaseEndsAt = duration ? new Date(now.getTime() + duration * 1000).toISOString() : null;
  return {
    phaseStartedAt: now.toISOString(),
    phaseDurationSeconds: duration,
    phaseEndsAt,
  };
}

export function eventsToRows(
  lobbyId: string,
  round: number,
  events: GameEvent[]
): { lobby_id: string; round: number; type: string; payload: Record<string, unknown>; visible_to: string }[] {
  return events.map((e) => ({
    lobby_id: lobbyId,
    round,
    type: e.type,
    payload: e.payload,
    visible_to: visibilityToColumn(e.visibility),
  }));
}

export function eventsToRpcArray(
  events: GameEvent[]
): { type: string; payload: Record<string, unknown>; visible_to: string }[] {
  return events.map((e) => ({
    type: e.type,
    payload: e.payload,
    visible_to: visibilityToColumn(e.visibility),
  }));
}

/** Validates that a payload field is a non-empty string, throwing a clear
 * error otherwise. Used to guard action payloads before they reach the
 * engine. */
export function requireStringField(
  payload: Record<string, unknown>,
  field: string
): string {
  const value = payload[field];
  if (typeof value !== "string" || value.length === 0) {
    throw new EngineError("INVALID_PAYLOAD", `Field "${field}" must be a non-empty string`);
  }
  return value;
}

// ── Public/secret state splitting ──────────────────────────────────────
//
// GameState.data is a single combined object while the engine is
// computing an outcome, but it must NEVER be persisted as one blob into
// game_sessions.state — that column is readable by every lobby member via
// RLS. Before writing, split it using the GameDefinition's declared
// secretDataKeys; the secret half goes to game_session_secrets, a table
// with no client-facing RLS policies at all.

export interface SplitState {
  publicState: Record<string, unknown>;
  secretState: Record<string, unknown>;
}

export function splitStateForPersistence(gameType: string, data: Record<string, unknown>): SplitState {
  const def = getGameDefinition(gameType);
  const secretKeys = new Set(def.secretDataKeys);
  const publicState: Record<string, unknown> = {};
  const secretState: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (secretKeys.has(key)) {
      secretState[key] = value;
    } else {
      publicState[key] = value;
    }
  }
  return { publicState, secretState };
}

/** Reconstructs the combined GameState.data the engine expects, from the
 * separately-stored public and secret halves. */
export function mergeState(
  publicState: Record<string, unknown>,
  secretState: Record<string, unknown>
): Record<string, unknown> {
  return { ...publicState, ...secretState };
}

export function buildGameState(
  lobbyId: string,
  phase: string,
  round: number,
  players: GameState["players"],
  publicState: Record<string, unknown>,
  secretState: Record<string, unknown>
): GameState {
  return {
    lobbyId,
    phase,
    round,
    players,
    data: mergeState(publicState, secretState),
  };
}

export function playersToRpcArray(
  players: GameState["players"]
): { player_id: string; is_alive: boolean; score: number }[] {
  return players.map((p) => ({ player_id: p.id, is_alive: p.isAlive, score: p.score }));
}

export function deadPlayerIds(players: GameState["players"]): string[] {
  return players.filter((p) => !p.isAlive).map((p) => p.id);
}
