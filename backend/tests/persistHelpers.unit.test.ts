// tests/persistHelpers.unit.test.ts
//
// Run with: deno test tests/persistHelpers.unit.test.ts

import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.190.0/testing/asserts.ts";
import {
  buildGameState,
  computePhaseTiming,
  deadPlayerIds,
  eventsToRows,
  mergeState,
  playersToRpcArray,
  splitStateForPersistence,
  visibilityToColumn,
} from "../supabase/functions/_shared/engine/persistHelpers.ts";

Deno.test("visibilityToColumn: public", () => {
  assertEquals(visibilityToColumn({ kind: "public" }), "public");
});

Deno.test("visibilityToColumn: role", () => {
  assertEquals(
    visibilityToColumn({ kind: "role", role: "mafia" }),
    "role:mafia",
  );
});

Deno.test("visibilityToColumn: player", () => {
  assertEquals(
    visibilityToColumn({ kind: "player", playerId: "p1" }),
    "player:p1",
  );
});

Deno.test("computePhaseTiming: uses the authoritative GameDefinition duration for mafia NIGHT", () => {
  const now = new Date("2026-01-01T00:00:00.000Z");
  const timing = computePhaseTiming("mafia", "NIGHT", now);
  assertEquals(timing.phaseDurationSeconds, 45);
  assertEquals(timing.phaseStartedAt, now.toISOString());
  assertEquals(
    timing.phaseEndsAt,
    new Date(now.getTime() + 45_000).toISOString(),
  );
});

Deno.test("computePhaseTiming: LOBBY has no timeout", () => {
  const now = new Date("2026-01-01T00:00:00.000Z");
  const timing = computePhaseTiming("mafia", "LOBBY", now);
  assertEquals(timing.phaseDurationSeconds, null);
  assertEquals(timing.phaseEndsAt, null);
});

Deno.test("eventsToRows: maps GameEvent[] to insertable rows with correct visible_to", () => {
  const rows = eventsToRows("lobby-1", 2, [
    { type: "GAME_STARTED", payload: {}, visibility: { kind: "public" } },
    {
      type: "MAFIA_ACTION",
      payload: { targetId: "p2" },
      visibility: { kind: "role", role: "mafia" },
    },
    {
      type: "DOCTOR_ACTION",
      payload: {},
      visibility: { kind: "player", playerId: "p3" },
    },
  ]);

  assertEquals(rows.length, 3);
  assertEquals(rows[0].visible_to, "public");
  assertEquals(rows[1].visible_to, "role:mafia");
  assertEquals(rows[2].visible_to, "player:p3");
  assertEquals(
    rows.every((r) => r.lobby_id === "lobby-1" && r.round === 2),
    true,
  );
});

// ── Added during the atomic-persistence / secret-leak hardening pass ────

Deno.test("splitStateForPersistence: mafia's roles and night data are classified as secret, votes is public", () => {
  const data = {
    roles: { p1: "mafia", p2: "citizen" },
    night: { mafiaTargetId: "p2", mafiaVoters: {} },
    votes: { p3: "p4" },
  };
  const { publicState, secretState } = splitStateForPersistence("mafia", data);

  assertEquals(Object.keys(publicState).sort(), ["votes"]);
  assertEquals(Object.keys(secretState).sort(), ["night", "roles"]);
  assertEquals(publicState.votes, { p3: "p4" });
  assertEquals(secretState.roles, { p1: "mafia", p2: "citizen" });
});

Deno.test("splitStateForPersistence: the public half never contains a role string anywhere, even serialized", () => {
  const data = {
    roles: { p1: "mafia", p2: "detective", p3: "doctor", p4: "citizen" },
    night: { mafiaTargetId: "p4" },
    votes: {},
  };
  const { publicState } = splitStateForPersistence("mafia", data);
  const serialized = JSON.stringify(publicState);

  // The whole point of this fix: nothing role-shaped should be reachable
  // from what gets written into the RLS-readable game_sessions.state.
  assert(!serialized.includes("mafia"));
  assert(!serialized.includes("detective"));
  assert(!serialized.includes("doctor"));
});

Deno.test("mergeState + splitStateForPersistence round-trip losslessly", () => {
  const original = {
    roles: { p1: "mafia" },
    night: { mafiaTargetId: "p2" },
    votes: { p3: "p4" },
  };
  const { publicState, secretState } = splitStateForPersistence(
    "mafia",
    original,
  );
  const merged = mergeState(publicState, secretState);
  assertEquals(merged, original);
});

Deno.test("buildGameState assembles a full GameState from separately-stored public/secret halves", () => {
  const state = buildGameState(
    "lobby-1",
    "NIGHT",
    2,
    [{ id: "p1", userId: "u1", isAlive: true, score: 0, team: null }],
    { votes: {} },
    { roles: { p1: "mafia" }, night: {} },
  );
  assertEquals(state.lobbyId, "lobby-1");
  assertEquals(state.phase, "NIGHT");
  assertEquals(state.round, 2);
  assertEquals(state.data, { votes: {}, roles: { p1: "mafia" }, night: {} });
});

Deno.test("playersToRpcArray / deadPlayerIds shape data correctly for the RPC call", () => {
  const players = [
    { id: "p1", userId: "u1", isAlive: true, score: 3, team: null },
    { id: "p2", userId: "u2", isAlive: false, score: 0, team: null },
  ];
  assertEquals(playersToRpcArray(players), [
    { player_id: "p1", is_alive: true, score: 3 },
    { player_id: "p2", is_alive: false, score: 0 },
  ]);
  assertEquals(deadPlayerIds(players), ["p2"]);
});
