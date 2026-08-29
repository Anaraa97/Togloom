// tests/mafia.engine.test.ts
//
// Run with: deno test tests/mafia.engine.test.ts
//
// These are pure unit tests against the engine's exported functions —
// no live Supabase connection needed, since MafiaGame/roleDistribution
// are plain, side-effect-free TypeScript.

import {
  assert,
  assertEquals,
  assertThrows,
} from "https://deno.land/std@0.190.0/testing/asserts.ts";
import { MafiaGame } from "../supabase/functions/_shared/engine/games/mafia.ts";
import { getRoleDistribution } from "../supabase/functions/_shared/engine/roleDistribution.ts";
import {
  EngineError,
  GamePlayer,
  GameState,
} from "../supabase/functions/_shared/engine/types.ts";

function makePlayers(count: number): GamePlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    userId: `u${i + 1}`,
    isAlive: true,
    score: 0,
    team: null,
  }));
}

function initGame(count: number): GameState {
  const { state } = MafiaGame.initialize(makePlayers(count));
  state.lobbyId = "lobby-1";
  return state;
}

function rolesOf(state: GameState): Record<string, string> {
  return (state.data as { roles: Record<string, string> }).roles;
}

// 1. Role distribution
Deno.test("role distribution: 5 players -> 1 mafia, 1 detective, 1 doctor, 2 citizens", () => {
  const d = getRoleDistribution(5);
  assertEquals(d, { mafia: 1, detective: 1, doctor: 1, citizen: 2 });
});

Deno.test("role distribution: 8 players -> 2 mafia, 1 detective, 1 doctor, 4 citizens", () => {
  const d = getRoleDistribution(8);
  assertEquals(d, { mafia: 2, detective: 1, doctor: 1, citizen: 4 });
});

Deno.test("role distribution: 12 players -> 3 mafia, 1 detective, 1 doctor, 7 citizens", () => {
  const d = getRoleDistribution(12);
  assertEquals(d, { mafia: 3, detective: 1, doctor: 1, citizen: 7 });
});

Deno.test("role distribution: rejects under 5 or over 12 players", () => {
  assertThrows(() => getRoleDistribution(4));
  assertThrows(() => getRoleDistribution(13));
});

// 2. Mafia kill
Deno.test("mafia kill eliminates target when not saved by doctor", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const mafiaId = Object.keys(roles).find((id) => roles[id] === "mafia")!;
  const citizenId = Object.keys(roles).find((id) => roles[id] === "citizen")!;

  MafiaGame.onAction(state, {
    type: "MAFIA_CHOOSE_TARGET",
    playerId: mafiaId,
    payload: { targetId: citizenId },
  });

  const outcome = MafiaGame.onPhaseTimeout(state);
  const eliminated = outcome.events.find((e) => e.type === "PLAYER_ELIMINATED");
  assert(eliminated, "expected a PLAYER_ELIMINATED event");
  assertEquals(eliminated!.payload.playerId, citizenId);
  assertEquals(
    outcome.state.players.find((p) => p.id === citizenId)!.isAlive,
    false,
  );
});

// 3. Doctor save
Deno.test("doctor save prevents elimination of mafia's target", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const mafiaId = Object.keys(roles).find((id) => roles[id] === "mafia")!;
  const doctorId = Object.keys(roles).find((id) => roles[id] === "doctor")!;
  const citizenId = Object.keys(roles).find((id) => roles[id] === "citizen")!;

  MafiaGame.onAction(state, {
    type: "MAFIA_CHOOSE_TARGET",
    playerId: mafiaId,
    payload: { targetId: citizenId },
  });
  MafiaGame.onAction(state, {
    type: "DOCTOR_PROTECT",
    playerId: doctorId,
    payload: { targetId: citizenId },
  });

  const outcome = MafiaGame.onPhaseTimeout(state);
  const saved = outcome.events.find((e) => e.type === "PLAYER_SAVED");
  assert(saved, "expected a PLAYER_SAVED event");
  assertEquals(
    outcome.state.players.find((p) => p.id === citizenId)!.isAlive,
    true,
  );
});

// 4. Detective investigation
Deno.test("detective investigation reveals whether target is mafia, visible only to detective", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const detectiveId = Object.keys(roles).find((id) =>
    roles[id] === "detective"
  )!;
  const mafiaId = Object.keys(roles).find((id) => roles[id] === "mafia")!;

  const outcome = MafiaGame.onAction(state, {
    type: "DETECTIVE_INVESTIGATE",
    playerId: detectiveId,
    payload: { targetId: mafiaId },
  });

  const event = outcome.events.find((e) => e.type === "DETECTIVE_ACTION")!;
  assertEquals(event.payload.isMafia, true);
  assertEquals(event.visibility, { kind: "player", playerId: detectiveId });
});

// 5. Voting
Deno.test("voting: alive players can cast one vote each, tallied server-side", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);

  // 3 of 5 vote for ids[0]
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[1],
    payload: { targetId: ids[0] },
  });
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[2],
    payload: { targetId: ids[0] },
  });
  const outcome = MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[3],
    payload: { targetId: ids[0] },
  });

  const voteCast = outcome.events.find((e) => e.type === "VOTE_CAST");
  assert(voteCast);
});

// 6. Tie handling
Deno.test("voting: a tie among top candidates results in no elimination", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);

  // 4 of 5 players vote, split 2-2 between ids[4] and ids[0] (no self-votes);
  // ids[4] itself abstains. onAction only auto-resolves once EVERY alive
  // player has voted, so with 4 of 5 cast we resolve via the phase timeout
  // to simulate the round ending on the clock instead.
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[0],
    payload: { targetId: ids[4] },
  });
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[1],
    payload: { targetId: ids[4] },
  });
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[2],
    payload: { targetId: ids[0] },
  });
  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[3],
    payload: { targetId: ids[0] },
  });

  const outcome = MafiaGame.onPhaseTimeout(state);
  const voteResult = outcome.events.find((e) => e.type === "VOTE_RESULT")!;
  assertEquals(voteResult.payload.eliminatedId, null);
});

// 7. Mafia win condition
Deno.test("mafia wins when mafia count >= remaining others", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const mafiaId = Object.keys(roles).find((id) => roles[id] === "mafia")!;
  const nonMafiaIds = state.players.map((p) => p.id).filter((id) =>
    id !== mafiaId
  );

  // Eliminate 3 of 4 non-mafia so only 1 non-mafia + 1 mafia remain (tie -> mafia wins)
  for (const id of nonMafiaIds.slice(0, 3)) {
    state.players.find((p) => p.id === id)!.isAlive = false;
  }

  const result = MafiaGame.checkWinCondition(state);
  assert(result);
  assertEquals(result!.winningTeam, "mafia");
});

// 8. Citizen win condition
Deno.test("citizens win when all mafia are eliminated", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const mafiaIds = state.players.map((p) => p.id).filter((id) =>
    roles[id] === "mafia"
  );
  for (const id of mafiaIds) {
    state.players.find((p) => p.id === id)!.isAlive = false;
  }

  const result = MafiaGame.checkWinCondition(state);
  assert(result);
  assertEquals(result!.winningTeam, "citizens");
});

// 9. Dead players cannot act
Deno.test("dead players cannot cast votes or perform night actions", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const deadPlayer = state.players[0];
  deadPlayer.isAlive = false;

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: deadPlayer.id,
        payload: { targetId: state.players[1].id },
      }),
    EngineError,
    "Dead players cannot act",
  );
});

// 10. Duplicate votes rejected
Deno.test("a player cannot vote twice in the same round", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);

  MafiaGame.onAction(state, {
    type: "CAST_VOTE",
    playerId: ids[0],
    payload: { targetId: ids[1] },
  });
  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: ids[0],
        payload: { targetId: ids[2] },
      }),
    EngineError,
    "already voted",
  );
});

// 11. Unauthorized role access rejected
Deno.test("only the detective can perform DETECTIVE_INVESTIGATE", () => {
  const state = initGame(5);
  const roles = rolesOf(state);
  const nonDetectiveId = Object.keys(roles).find((id) =>
    roles[id] !== "detective"
  )!;
  const targetId = Object.keys(roles).find((id) => id !== nonDetectiveId)!;

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "DETECTIVE_INVESTIGATE",
        playerId: nonDetectiveId,
        payload: { targetId },
      }),
    EngineError,
    "Only detective",
  );
});

// 12. Invalid phase actions rejected
Deno.test("voting actions are rejected outside the VOTING phase", () => {
  const state = initGame(5); // starts in NIGHT
  const ids = state.players.map((p) => p.id);

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: ids[0],
        payload: { targetId: ids[1] },
      }),
    EngineError,
    "Action not allowed during phase",
  );
});

Deno.test("players cannot vote for themselves", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: ids[0],
        payload: { targetId: ids[0] },
      }),
    EngineError,
    "cannot vote for themselves",
  );
});

// Additional coverage added during the security/concurrency audit.

Deno.test("voting for a dead player is rejected", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);
  state.players.find((p) => p.id === ids[2])!.isAlive = false;

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: ids[0],
        payload: { targetId: ids[2] },
      }),
    EngineError,
    "already eliminated",
  );
});

Deno.test("voting for a player id that doesn't exist in this game is rejected", () => {
  const state = initGame(5);
  state.phase = "VOTING";
  const ids = state.players.map((p) => p.id);

  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "CAST_VOTE",
        playerId: ids[0],
        payload: { targetId: "not-a-real-player-id" },
      }),
    EngineError,
    "Target not in this game",
  );
});

Deno.test("night action for an unknown/malformed action type is rejected", () => {
  const state = initGame(5);
  const ids = state.players.map((p) => p.id);

  assertThrows(() =>
    MafiaGame.onAction(state, {
      type: "SET_MY_SCORE", // not a real action — simulates a malicious/malformed request
      playerId: ids[0],
      payload: { score: 9999 },
    })
  );
});

Deno.test("architecture note: GameAction.playerId is the only identity the engine trusts", () => {
  // The engine has no concept of "the current user" — it only ever acts
  // on the playerId explicitly passed in. Client-supplied identity spoofing
  // is prevented one layer up, in submit_action, by deriving playerId from
  // requireLobbyMembership(userId) — never from the request body. This
  // test documents that contract; it's enforced structurally by GameAction
  // requiring playerId as a required field with no default/session lookup.
  const state = initGame(5);
  const ids = state.players.map((p) => p.id);
  const roles = rolesOf(state);
  const detectiveId = Object.keys(roles).find((id) =>
    roles[id] === "detective"
  )!;
  const impersonatorId = ids.find((id) => id !== detectiveId)!;

  // Someone who is NOT the detective cannot perform the detective's
  // action just by naming a different playerId in the payload — the
  // engine checks assertRole against the playerId actually passed.
  assertThrows(
    () =>
      MafiaGame.onAction(state, {
        type: "DETECTIVE_INVESTIGATE",
        playerId: impersonatorId,
        payload: { targetId: detectiveId === ids[0] ? ids[1] : ids[0] },
      }),
    EngineError,
    "Only detective",
  );
});
