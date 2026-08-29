// _shared/engine/types.ts
//
// Core contract every game must implement. The generic engine (engine.ts)
// only knows about these shapes — adding a new game means writing a new
// GameDefinition module, never touching this file or the engine loop.

export type Visibility =
  | { kind: "public" }
  | { kind: "role"; role: string }
  | { kind: "player"; playerId: string };

export interface GamePlayer {
  id: string; // game_players.id
  userId: string;
  isAlive: boolean;
  score: number;
  team?: string | null;
}

export interface GameState {
  lobbyId: string;
  phase: string;
  round: number;
  players: GamePlayer[];
  // Engine-specific working data (e.g. pending night actions, votes tally).
  // Stored as JSONB in game_sessions.state.
  data: Record<string, unknown>;
}

export interface GameAction {
  type: string; // e.g. 'CAST_VOTE', 'MAFIA_CHOOSE_TARGET'
  playerId: string; // game_players.id of the actor
  payload: Record<string, unknown>;
}

export interface GameEvent {
  type: string;
  payload: Record<string, unknown>;
  visibility: Visibility;
}

export interface GameResult {
  [key: string]: unknown;
  winningTeam?: string;
  winningPlayerIds: string[];
  finalScores: Record<string, number>; // playerId -> score
}

export interface PhaseDefinition {
  name: string;
  durationSeconds: number | null; // null = no auto-timeout (e.g. LOBBY)
}

export interface ActionOutcome {
  state: GameState;
  events: GameEvent[];
  result?: GameResult | null; // set when the game has ended
}

export interface GameDefinition {
  id: string; // 'mafia'
  minPlayers: number;
  maxPlayers: number;
  phases: PhaseDefinition[];
  /**
   * Top-level keys of GameState.data that contain secret information
   * (e.g. role assignments, in-progress night targets) and must NEVER be
   * written into the RLS-readable game_sessions.state column. Edge
   * Functions split persisted state using this list before writing to
   * the database — see persistHelpers.splitStateForPersistence.
   */
  secretDataKeys: string[];

  /** Build initial state and role assignment when the host starts the game. */
  initialize(players: GamePlayer[]): { state: GameState; events: GameEvent[] };

  /** Validate + apply a single player action against current state. */
  onAction(state: GameState, action: GameAction): ActionOutcome;

  /** Called by the server when a phase's timer expires. */
  onPhaseTimeout(state: GameState): ActionOutcome;

  /** Pure function: does the current state satisfy a win condition? */
  checkWinCondition(state: GameState): GameResult | null;
}

export class EngineError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}
