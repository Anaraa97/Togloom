// tests/concurrency.unit.test.ts
//
// The real apply_game_outcome RPC lives in Postgres and uses a row lock
// (SELECT ... FOR UPDATE) plus an idempotency ledger, so it can't be
// fully unit tested without a live database. This file simulates the
// EXACT same algorithm — a single mutex-guarded critical section that
// (a) short-circuits on a previously-seen request_id and (b) checks an
// optimistic version before applying a mutation — to prove the algorithm
// itself is correct. The integration test suite (tests/integration/)
// exercises the real Postgres function.
//
// Run with: deno test tests/concurrency.unit.test.ts

import { assertEquals } from "https://deno.land/std@0.190.0/testing/asserts.ts";

interface RpcResult {
  status: "ok" | "conflict";
  version?: number;
}

/** A tiny async mutex — models the row lock apply_game_outcome takes via
 * `SELECT ... FOR UPDATE`: whoever calls acquire() second waits until the
 * first releases, exactly like a second Postgres transaction blocking on
 * the same locked row. */
class AsyncMutex {
  private queue: Promise<void> = Promise.resolve();

  async run<T>(fn: () => T | Promise<T>): Promise<T> {
    let release: () => void;
    const prior = this.queue;
    this.queue = new Promise((resolve) => (release = resolve));
    await prior;
    try {
      return await fn();
    } finally {
      release!();
    }
  }
}

/** Simulates apply_game_outcome's semantics: idempotency-first, then
 * optimistic version check, then mutation — all inside one lock. */
class FakeAtomicStore {
  private mutex = new AsyncMutex();
  private version = 1;
  private publicState: Record<string, unknown> = { votes: {} };
  private requestLedger = new Map<string, RpcResult>();

  async apply(
    requestId: string,
    expectedVersion: number,
    mutate: (current: Record<string, unknown>) => Record<string, unknown>,
  ): Promise<RpcResult> {
    return this.mutex.run(() => {
      const cached = this.requestLedger.get(requestId);
      if (cached) return cached; // idempotency: identical result, no reprocessing

      if (this.version !== expectedVersion) {
        const result: RpcResult = { status: "conflict" };
        this.requestLedger.set(requestId, result);
        return result;
      }

      this.publicState = mutate(this.publicState);
      this.version += 1;
      const result: RpcResult = { status: "ok", version: this.version };
      this.requestLedger.set(requestId, result);
      return result;
    });
  }

  snapshot() {
    return { version: this.version, publicState: this.publicState };
  }
}

Deno.test("two different voters casting valid votes concurrently: one commits and one conflicts", async () => {
  const store = new FakeAtomicStore();

  // Both requests read version=1 "at the same time" before either commits.
  const callA = () =>
    store.apply("req-A", 1, (state) => ({
      votes: { ...(state.votes as Record<string, string>), voterA: "targetX" },
    }));
  const callB = () =>
    store.apply("req-B", 1, (state) => ({
      votes: { ...(state.votes as Record<string, string>), voterB: "targetY" },
    }));

  const [resultA, resultB] = await Promise.all([callA(), callB()]);

  // Because the mutex serializes them, one gets version 1 -> 2 (ok), and
  // the other — still holding the stale expectedVersion=1 it captured
  // before either committed — correctly gets a conflict. This is the
  // expected MVP behavior: the loser's caller (submit_action) re-reads
  // fresh state and retries with a NEW request_id and the new version,
  // at which point its vote applies cleanly (see next test).
  const outcomes = [resultA.status, resultB.status].sort();
  assertEquals(outcomes, ["conflict", "ok"]);
});

Deno.test("a request that lost the race succeeds on retry against fresh version, and both votes end up recorded", async () => {
  const store = new FakeAtomicStore();

  const resultA = await store.apply("req-A", 1, (state) => ({
    votes: { ...(state.votes as Record<string, string>), voterA: "targetX" },
  }));
  assertEquals(resultA.status, "ok");

  // B retried with a fresh version + new request id after seeing conflict.
  const fresh = store.snapshot();
  const resultB = await store.apply("req-B-retry", fresh.version, (state) => ({
    votes: { ...(state.votes as Record<string, string>), voterB: "targetY" },
  }));

  assertEquals(resultB.status, "ok");
  assertEquals(store.snapshot().publicState.votes, {
    voterA: "targetX",
    voterB: "targetY",
  });
});

Deno.test("same player submitting two votes concurrently (double-tap): only one is applied, the second conflicts", async () => {
  const store = new FakeAtomicStore();

  // Both taps read the same starting version before either commits, and
  // both would (incorrectly, if unprotected) try to record a vote for
  // the SAME voter — the second must not silently overwrite the first.
  const tap1 = () =>
    store.apply("tap-1", 1, (state) => ({
      votes: { ...(state.votes as Record<string, string>), voterA: "targetX" },
    }));
  const tap2 = () =>
    store.apply("tap-2", 1, (state) => ({
      votes: { ...(state.votes as Record<string, string>), voterA: "targetZ" }, // changed their mind mid-flight
    }));

  const [r1, r2] = await Promise.all([tap1(), tap2()]);
  const statuses = [r1.status, r2.status].sort();
  assertEquals(statuses, ["conflict", "ok"]);
  // Exactly one of the two target choices won — never a merged/corrupted state.
  const finalTarget = store.snapshot().publicState.votes as Record<
    string,
    string
  >;
  assertEquals(Object.keys(finalTarget).length, 1);
});

Deno.test("player action racing a phase timeout: whichever commits first wins, the other is rejected", async () => {
  const store = new FakeAtomicStore();

  const playerAction = () =>
    store.apply("action-req", 1, (state) => ({
      votes: {
        ...(state.votes as Record<string, string>),
        lastResolvedBy: "action" as unknown as string,
      },
    }));
  const timeoutWorker = () =>
    store.apply("timeout:lobby-1:1:VOTING", 1, (state) => ({
      votes: {
        ...(state.votes as Record<string, string>),
        lastResolvedBy: "timeout" as unknown as string,
      },
    }));

  const [actionResult, timeoutResult] = await Promise.all([
    playerAction(),
    timeoutWorker(),
  ]);
  const statuses = [actionResult.status, timeoutResult.status].sort();
  assertEquals(statuses, ["conflict", "ok"]);
  // Whichever won is the one reflected in state — never a mix of both,
  // never a double phase resolution.
});

Deno.test("two timeout workers racing with the SAME deterministic request_id: only one applies, both get the identical cached result", async () => {
  const store = new FakeAtomicStore();
  let mutationCount = 0;

  const worker = () =>
    store.apply("timeout:lobby-1:2:NIGHT", 1, (state) => {
      mutationCount += 1;
      return {
        votes: { ...(state.votes as Record<string, string>), resolved: "true" },
      };
    });

  const [resultA, resultB] = await Promise.all([worker(), worker()]);

  // The mutex serializes the two calls; the second sees the SAME
  // request_id already in the ledger and returns the cached result
  // WITHOUT calling mutate again.
  assertEquals(resultA, resultB);
  assertEquals(mutationCount, 1);
});

Deno.test("duplicate request retry: submitting the identical request_id twice never reprocesses", async () => {
  const store = new FakeAtomicStore();
  let mutationCount = 0;

  const submit = () =>
    store.apply("client-request-abc", 1, (state) => {
      mutationCount += 1;
      return {
        votes: {
          ...(state.votes as Record<string, string>),
          voterA: "targetX",
        },
      };
    });

  const first = await submit();
  const secondRetry = await submit(); // client resent after not receiving the first response

  assertEquals(first, secondRetry);
  assertEquals(mutationCount, 1);
  assertEquals(store.snapshot().version, 2); // only incremented once
});
