// _shared/engine/engine.ts
//
// Game-agnostic engine loop. Knows nothing about Mafia specifically —
// it looks up the right GameDefinition by game_type and delegates.
// Adding a new game later means registering it here, not modifying
// any of the logic below.

import { GameDefinition, GameState, GameAction, ActionOutcome, EngineError } from "./types.ts";
import { MafiaGame } from "./games/mafia.ts";

const REGISTRY: Record<string, GameDefinition> = {
  mafia: MafiaGame,
};

export function getGameDefinition(gameType: string): GameDefinition {
  const def = REGISTRY[gameType];
  if (!def) {
    throw new EngineError("UNKNOWN_GAME_TYPE", `No game registered for type: ${gameType}`);
  }
  return def;
}

export function initializeGame(
  gameType: string,
  lobbyId: string,
  players: GameState["players"]
) {
  const def = getGameDefinition(gameType);
  const { state, events } = def.initialize(players);
  state.lobbyId = lobbyId;
  return { state, events, phases: def.phases };
}

export function applyAction(
  gameType: string,
  state: GameState,
  action: GameAction
): ActionOutcome {
  const def = getGameDefinition(gameType);
  return def.onAction(state, action);
}

export function applyPhaseTimeout(gameType: string, state: GameState): ActionOutcome {
  const def = getGameDefinition(gameType);
  return def.onPhaseTimeout(state);
}

export function getPhaseDuration(gameType: string, phase: string): number | null {
  const def = getGameDefinition(gameType);
  const found = def.phases.find((p) => p.name === phase);
  return found ? found.durationSeconds : null;
}
