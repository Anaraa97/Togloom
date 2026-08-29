// _shared/engine/games/mafia.ts
//
// Deterministic Mafia implementation. No AI. All phase transitions and
// win-condition checks are pure functions of GameState.
//
// Phases used (collapsed from the 13 conceptual steps in the design doc
// into a server state machine — ROLE_ASSIGNMENT/MAFIA_ACTION/DETECTIVE_ACTION/
// DOCTOR_ACTION are all sub-steps that happen *within* the NIGHT phase via
// distinct action types, since they're simultaneous, not sequential turns):
//
//   LOBBY -> NIGHT -> DAY -> VOTING -> (NIGHT | RESULTS)

import {
  ActionOutcome,
  EngineError,
  GameAction,
  GameDefinition,
  GameEvent,
  GamePlayer,
  GameResult,
  GameState,
} from "../types.ts";
import { buildRolePool, shuffle } from "../roleDistribution.ts";

const NIGHT_DURATION = 45;
const DAY_DURATION = 90;
const VOTING_DURATION = 45;

interface MafiaNightActions {
  mafiaTargetId?: string; // agreed/last-submitted mafia target
  mafiaVoters: Record<string, string>; // playerId -> targetId, for simple majority among mafia
  detectiveTargetId?: string;
  doctorTargetId?: string;
}

interface MafiaData {
  roles: Record<string, string>; // playerId -> role (server-side only; never sent wholesale to clients)
  night: MafiaNightActions;
  votes: Record<string, string>; // voterId -> targetId, current round
}

function data(state: GameState): MafiaData {
  return state.data as unknown as MafiaData;
}

function alivePlayers(state: GameState): GamePlayer[] {
  return state.players.filter((p) => p.isAlive);
}

function playerRole(state: GameState, playerId: string): string | undefined {
  return data(state).roles[playerId];
}

function countAliveByRole(state: GameState, role: string): number {
  return alivePlayers(state).filter((p) => playerRole(state, p.id) === role)
    .length;
}

function isMafiaTeam(role: string): boolean {
  return role === "mafia";
}

export const MafiaGame: GameDefinition = {
  id: "mafia",
  minPlayers: 5,
  maxPlayers: 12,
  // "roles" (the full player->role map) and "night" (in-progress, not-yet-
  // revealed mafia/detective/doctor targets) must never end up in the
  // RLS-readable game_sessions.state — only "votes" is safe to be public
  // (it's redundant with the already-public VOTE_CAST events anyway).
  secretDataKeys: ["roles", "night"],
  phases: [
    { name: "LOBBY", durationSeconds: null },
    { name: "NIGHT", durationSeconds: NIGHT_DURATION },
    { name: "DAY", durationSeconds: DAY_DURATION },
    { name: "VOTING", durationSeconds: VOTING_DURATION },
    { name: "RESULTS", durationSeconds: null },
  ],

  initialize(players) {
    if (players.length < this.minPlayers || players.length > this.maxPlayers) {
      throw new EngineError(
        "INVALID_PLAYER_COUNT",
        `Mafia requires ${this.minPlayers}-${this.maxPlayers} players, got ${players.length}`,
      );
    }

    const pool = shuffle(buildRolePool(players.length));
    const roles: Record<string, string> = {};
    players.forEach((p, i) => {
      roles[p.id] = pool[i];
    });

    const state: GameState = {
      lobbyId: players.length ? "" : "", // set by caller after construction
      phase: "NIGHT",
      round: 1,
      players: players.map((p) => ({ ...p, isAlive: true, score: 0 })),
      data: {
        roles,
        night: { mafiaVoters: {} },
        votes: {},
      } satisfies MafiaData,
    };

    const events: GameEvent[] = [
      {
        type: "GAME_STARTED",
        payload: { playerCount: players.length },
        visibility: { kind: "public" },
      },
    ];

    // Private role-assignment events — one per player, visible only to them.
    for (const p of players) {
      const role = roles[p.id];
      const payload: Record<string, unknown> = { role };
      if (role === "mafia") {
        payload.fellowMafia = players
          .filter((other) => other.id !== p.id && roles[other.id] === "mafia")
          .map((other) => other.id);
      }
      events.push({
        type: "ROLE_ASSIGNED",
        payload,
        visibility: { kind: "player", playerId: p.id },
      });
    }

    events.push({
      type: "PHASE_STARTED",
      payload: { phase: "NIGHT", round: 1, durationSeconds: NIGHT_DURATION },
      visibility: { kind: "public" },
    });

    return { state, events };
  },

  onAction(state, action) {
    switch (action.type) {
      case "MAFIA_CHOOSE_TARGET":
        return handleMafiaTarget(state, action);
      case "DETECTIVE_INVESTIGATE":
        return handleDetectiveInvestigate(state, action);
      case "DOCTOR_PROTECT":
        return handleDoctorProtect(state, action);
      case "CAST_VOTE":
        return handleCastVote(state, action);
      default:
        throw new EngineError(
          "UNKNOWN_ACTION",
          `Unknown action type: ${action.type}`,
        );
    }
  },

  onPhaseTimeout(state) {
    switch (state.phase) {
      case "NIGHT":
        return resolveNight(state);
      case "VOTING":
        return resolveVoting(state);
      case "DAY":
        return transitionTo(state, "VOTING", VOTING_DURATION, []);
      default:
        return { state, events: [] };
    }
  },

  checkWinCondition(state) {
    const aliveMafia = countAliveByRole(state, "mafia");
    const aliveOthers = alivePlayers(state).length - aliveMafia;

    if (aliveMafia === 0) {
      return {
        winningTeam: "citizens",
        winningPlayerIds: state.players
          .filter((p) => playerRole(state, p.id) !== "mafia")
          .map((p) => p.id),
        finalScores: Object.fromEntries(
          state.players.map((p) => [p.id, p.score]),
        ),
      };
    }
    if (aliveMafia >= aliveOthers) {
      return {
        winningTeam: "mafia",
        winningPlayerIds: state.players
          .filter((p) => playerRole(state, p.id) === "mafia")
          .map((p) => p.id),
        finalScores: Object.fromEntries(
          state.players.map((p) => [p.id, p.score]),
        ),
      };
    }
    return null;
  },
};

// ── Action handlers ─────────────────────────────────────────────────────

function assertPhase(state: GameState, phase: string) {
  if (state.phase !== phase) {
    throw new EngineError(
      "INVALID_PHASE",
      `Action not allowed during phase ${state.phase}`,
    );
  }
}

function assertAlive(state: GameState, playerId: string) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) {
    throw new EngineError("PLAYER_NOT_FOUND", "Player not in this game");
  }
  if (!player.isAlive) {
    throw new EngineError("PLAYER_DEAD", "Dead players cannot act");
  }
}

function assertRole(state: GameState, playerId: string, role: string) {
  if (playerRole(state, playerId) !== role) {
    throw new EngineError(
      "UNAUTHORIZED_ROLE",
      `Only ${role} may perform this action`,
    );
  }
}

function assertTargetAlive(state: GameState, targetId: string) {
  const target = state.players.find((p) => p.id === targetId);
  if (!target) {
    throw new EngineError("TARGET_NOT_FOUND", "Target not in this game");
  }
  if (!target.isAlive) {
    throw new EngineError("TARGET_DEAD", "Target is already eliminated");
  }
}

function handleMafiaTarget(
  state: GameState,
  action: GameAction,
): ActionOutcome {
  assertPhase(state, "NIGHT");
  assertAlive(state, action.playerId);
  assertRole(state, action.playerId, "mafia");
  const targetId = String(action.payload.targetId ?? "");
  assertTargetAlive(state, targetId);

  const d = data(state);
  d.night.mafiaVoters[action.playerId] = targetId;

  // Simple majority among current mafia votes becomes the tentative target.
  const tally: Record<string, number> = {};
  for (const t of Object.values(d.night.mafiaVoters)) {
    tally[t] = (tally[t] ?? 0) + 1;
  }
  const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  d.night.mafiaTargetId = best?.[0];

  return {
    state,
    events: [
      {
        type: "MAFIA_ACTION",
        payload: { targetId },
        visibility: { kind: "role", role: "mafia" },
      },
    ],
  };
}

function handleDetectiveInvestigate(
  state: GameState,
  action: GameAction,
): ActionOutcome {
  assertPhase(state, "NIGHT");
  assertAlive(state, action.playerId);
  assertRole(state, action.playerId, "detective");
  const targetId = String(action.payload.targetId ?? "");
  assertTargetAlive(state, targetId);

  const d = data(state);
  d.night.detectiveTargetId = targetId;
  const targetRole = playerRole(state, targetId);
  const isMafia = isMafiaTeam(targetRole ?? "");

  return {
    state,
    events: [
      {
        type: "DETECTIVE_ACTION",
        payload: { targetId, isMafia },
        visibility: { kind: "player", playerId: action.playerId },
      },
    ],
  };
}

function handleDoctorProtect(
  state: GameState,
  action: GameAction,
): ActionOutcome {
  assertPhase(state, "NIGHT");
  assertAlive(state, action.playerId);
  assertRole(state, action.playerId, "doctor");
  const targetId = String(action.payload.targetId ?? "");
  assertTargetAlive(state, targetId);

  const d = data(state);
  d.night.doctorTargetId = targetId;

  return {
    state,
    events: [
      {
        type: "DOCTOR_ACTION",
        payload: { targetId },
        visibility: { kind: "player", playerId: action.playerId },
      },
    ],
  };
}

function handleCastVote(state: GameState, action: GameAction): ActionOutcome {
  assertPhase(state, "VOTING");
  assertAlive(state, action.playerId);
  const targetId = String(action.payload.targetId ?? "");
  assertTargetAlive(state, targetId);

  if (targetId === action.playerId) {
    throw new EngineError(
      "SELF_VOTE_NOT_ALLOWED",
      "Players cannot vote for themselves",
    );
  }

  const d = data(state);
  if (d.votes[action.playerId]) {
    throw new EngineError(
      "DUPLICATE_VOTE",
      "Player has already voted this round",
    );
  }
  d.votes[action.playerId] = targetId;

  const events: GameEvent[] = [
    {
      type: "VOTE_CAST",
      payload: { voterId: action.playerId, targetId },
      visibility: { kind: "public" },
    },
  ];

  // If every living player has voted, resolve immediately rather than
  // waiting for the timer.
  const alive = alivePlayers(state);
  if (Object.keys(d.votes).length >= alive.length) {
    const resolved = resolveVoting(state);
    return {
      state: resolved.state,
      events: [...events, ...resolved.events],
      result: resolved.result,
    };
  }

  return { state, events };
}

// ── Phase resolution ────────────────────────────────────────────────────

function resolveNight(state: GameState): ActionOutcome {
  const d = data(state);
  const events: GameEvent[] = [];

  const mafiaTarget = d.night.mafiaTargetId;
  const saved = d.night.doctorTargetId &&
    d.night.doctorTargetId === mafiaTarget;

  if (mafiaTarget && !saved) {
    const victim = state.players.find((p) => p.id === mafiaTarget);
    if (victim) {
      victim.isAlive = false;
      events.push({
        type: "PLAYER_ELIMINATED",
        payload: { playerId: mafiaTarget, cause: "mafia" },
        visibility: { kind: "public" },
      });
    }
  } else if (mafiaTarget && saved) {
    events.push({
      type: "PLAYER_SAVED",
      payload: { playerId: mafiaTarget },
      visibility: { kind: "public" },
    });
  }

  // reset night working data for next round
  d.night = { mafiaVoters: {} };

  const win = MafiaGame.checkWinCondition(state);
  if (win) {
    return endGame(state, events, win);
  }

  const transition = transitionTo(state, "DAY", DAY_DURATION, []);
  return { state: transition.state, events: [...events, ...transition.events] };
}

function resolveVoting(state: GameState): ActionOutcome {
  const d = data(state);
  const events: GameEvent[] = [];

  const tally: Record<string, number> = {};
  for (const targetId of Object.values(d.votes)) {
    tally[targetId] = (tally[targetId] ?? 0) + 1;
  }

  const entries = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  let eliminatedId: string | null = null;

  if (entries.length > 0) {
    const topCount = entries[0][1];
    const topCandidates = entries.filter(([, c]) => c === topCount).map((
      [id],
    ) => id);
    // Deterministic tie-break: no one is eliminated on a tie (matches
    // classic Mafia house rules and avoids arbitrary randomness in a
    // security-sensitive server decision).
    if (topCandidates.length === 1) {
      eliminatedId = topCandidates[0];
    }
  }

  events.push({
    type: "VOTE_RESULT",
    payload: { tally, eliminatedId },
    visibility: { kind: "public" },
  });

  if (eliminatedId) {
    const eliminated = state.players.find((p) => p.id === eliminatedId);
    if (eliminated) {
      eliminated.isAlive = false;
      events.push({
        type: "PLAYER_ELIMINATED",
        payload: { playerId: eliminatedId, cause: "vote" },
        visibility: { kind: "public" },
      });
    }
  }

  d.votes = {};

  const win = MafiaGame.checkWinCondition(state);
  if (win) {
    return endGame(state, events, win);
  }

  const nextRound = state.round + 1;
  const transition = transitionTo(
    state,
    "NIGHT",
    NIGHT_DURATION,
    [],
    nextRound,
  );
  return { state: transition.state, events: [...events, ...transition.events] };
}

function transitionTo(
  state: GameState,
  phase: string,
  durationSeconds: number,
  extraEvents: GameEvent[],
  round?: number,
): ActionOutcome {
  state.phase = phase;
  if (round !== undefined) state.round = round;
  return {
    state,
    events: [
      ...extraEvents,
      {
        type: "PHASE_STARTED",
        payload: { phase, round: state.round, durationSeconds },
        visibility: { kind: "public" },
      },
    ],
  };
}

function endGame(
  state: GameState,
  events: GameEvent[],
  result: GameResult,
): ActionOutcome {
  state.phase = "RESULTS";
  events.push({
    type: "GAME_OVER",
    payload: result,
    visibility: { kind: "public" },
  });
  return { state, events, result };
}
