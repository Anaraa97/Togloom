# AI Mission Challenge — Backend Foundation + Mafia Engine

Secure Supabase backend and a complete, deterministic Mafia game engine
for **AI Mission Challenge**, a real-time multiplayer social gaming
platform. This is the backend-only foundation, hardened through three
rounds of security/concurrency audit. No voice, AI Game Master, payments,
ads, friends, or matchmaking yet — those come after the frontend step.

---

## 1. What's in here

```
ai-mission-challenge/
├── README.md                          — this file
├── supabase/
│   ├── migrations/                    — 11 SQL files, run in order
│   │   ├── 0001_profiles.sql
│   │   ├── 0002_public_lobbies.sql
│   │   ├── 0003_game_players.sql
│   │   ├── 0004_game_roles.sql
│   │   ├── 0005_game_sessions.sql
│   │   ├── 0006_game_events.sql
│   │   ├── 0007_game_votes.sql
│   │   ├── 0008_teams_messages.sql
│   │   ├── 0009_rls_policies.sql
│   │   ├── 0010_security_and_concurrency_fixes.sql
│   │   └── 0011_atomic_persistence.sql
│   └── functions/
│       ├── _shared/
│       │   ├── supabaseAdmin.ts       — service-role client (server-only)
│       │   ├── auth.ts                — JWT verification, membership/host checks
│       │   └── engine/
│       │       ├── types.ts           — GameDefinition contract
│       │       ├── engine.ts          — game-agnostic dispatcher
│       │       ├── persistHelpers.ts  — state split/merge, RPC payload shaping
│       │       ├── roleDistribution.ts
│       │       └── games/
│       │           └── mafia.ts       — the only implemented game so far
│       ├── create_lobby/index.ts
│       ├── start_game/index.ts
│       ├── submit_action/index.ts     — the single gameplay entrypoint
│       └── process_timeouts/index.ts  — scheduled phase-timer sweep
└── tests/
    ├── mafia.engine.test.ts           — pure engine-logic unit tests
    ├── persistHelpers.unit.test.ts    — state-split / RPC-shaping unit tests
    ├── concurrency.unit.test.ts       — CAS + idempotency algorithm simulation
    └── integration/
        └── rls.integration.test.ts    — scaffold requiring a live project
```

---

## 2. Architecture in one page

- **The client never writes game state directly.** Every mutation goes
  through one of four Edge Functions (`create_lobby`, `start_game`,
  `submit_action`, `process_timeouts`), all using the Supabase
  **service role**, which is the only writer for `game_sessions`,
  `game_roles`, `game_events`, and score/alive state.
- **The game engine is game-agnostic.** `GameDefinition` (in `types.ts`)
  is the contract every game implements — `initialize`, `onAction`,
  `onPhaseTimeout`, `checkWinCondition`, plus a declared list of which
  `state.data` keys are secret (`secretDataKeys`). `engine.ts` just
  dispatches to whichever definition matches `lobby.game_type`. Adding a
  second game later means writing a new module under `games/` and
  registering it in `engine.ts` — nothing else changes.
- **Secret data never touches the RLS-readable row.** Mafia's role map
  and in-progress night targets live in `game_session_secrets`, a table
  with **zero** client-facing RLS policies (fully unreachable by
  anon/authenticated). `game_sessions.state` — which every lobby member
  *can* read — only ever holds non-secret working data.
- **All authoritative writes for one outcome are one transaction.**
  `apply_game_outcome` and `start_game_session` are Postgres functions
  (`SECURITY DEFINER`, `EXECUTE` granted only to `service_role`) that
  atomically update the session, secrets, events, players, roles, vote
  audit, and lobby status together. A failure anywhere rolls back
  everything — no partial state is possible.
- **Concurrency is handled with optimistic locking + idempotency.** Every
  write is gated by `game_sessions.version` (a compare-and-swap), and
  every `submit_action`/`process_timeouts` call carries a `request_id`
  that the RPC remembers — a retry (client network hiccup, or two
  overlapping cron ticks resolving the same timeout) returns the exact
  original result instead of reprocessing or double-applying.

---

## 3. Setup

1. `supabase init` (if not already), then copy the `supabase/` folder
   from this project into yours.
2. Apply all 11 migrations in order:
   ```
   supabase db push
   ```
   or, without linking a project:
   ```
   supabase db push --db-url "$SUPABASE_DB_URL"
   ```
3. Deploy the four Edge Functions:
   ```
   supabase functions deploy create_lobby
   supabase functions deploy start_game
   supabase functions deploy submit_action
   supabase functions deploy process_timeouts
   ```
4. Set Edge Function environment variables (Project Settings → Edge
   Functions):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET` — any random string, used to lock down `process_timeouts`
5. Enable Realtime (Database → Replication) on `game_events` and
   `game_sessions` only. Do **not** enable it on `game_session_secrets`
   or `action_requests` — they must stay invisible to clients entirely.
6. Schedule `process_timeouts` to run every 5–10 seconds, via pg_cron +
   pg_net, or an external cron hitting the function URL with header
   `x-cron-secret: <CRON_SECRET>`.
7. Confirm `apply_game_outcome` / `start_game_session` are locked down:
   ```sql
   select routine_name, grantee, privilege_type
   from information_schema.role_routine_grants
   where routine_name in ('apply_game_outcome', 'start_game_session');
   ```
   Only `service_role` should appear.

---

## 4. API surface

| Function | Body | Notes |
|---|---|---|
| `POST create_lobby` | `{ category, visibility, gameType, maxPlayers?, minPlayers? }` | Host auto-joins as first player. |
| `POST start_game` | `{ lobbyId }` | Host only (server-verified via `host_id`, never a client flag). |
| `POST submit_action` | `{ lobbyId, action, payload, requestId? }` | See below. |
| `POST process_timeouts` | *(cron-only, header `x-cron-secret`)* | Not client-callable. |

**`submit_action` actions** (Mafia): `MAFIA_CHOOSE_TARGET`,
`DETECTIVE_INVESTIGATE`, `DOCTOR_PROTECT`, `CAST_VOTE` — each takes
`payload: { targetId }`.

**`requestId`**: a client-generated string (e.g. `crypto.randomUUID()`).
Reuse the *same* value when retrying the same logical attempt (timeout,
no response received, dropped connection) — the server returns the exact
original result instead of reprocessing. Generate a *new* one for a
genuinely new action, e.g. after a `409 CONFLICT` once you've re-read
fresh state and decided what to submit next.

**Reading state:** clients subscribe to Postgres Changes on `game_events`
(filtered by `lobby_id`) and Presence on a `lobby:{lobbyId}` channel to
render state and reconnect (replay events since last-seen timestamp).
`game_sessions.state` is also safe to read directly — RLS allows it, and
it never contains role or in-progress night-action data.

---

## 5. Security model summary

- **Role secrecy:** a player can only read their own row in `game_roles`
  (RLS). `game_sessions.state` never contains role or night-action data —
  that lives in `game_session_secrets`, which has no client policies at
  all. Event visibility (`public` / `role:<x>` / `player:<id>`) is
  enforced both by RLS on `game_events.visible_to` and, defense-in-depth,
  by `submit_action` filtering its own synchronous response.
- **No direct client writes to authoritative tables.** `game_sessions`,
  `game_roles`, `game_events`, `game_votes` insert, `game_players`
  insert/update, `public_lobbies` insert/update — all denied by RLS
  default-deny (no policy = no access) for `anon`/`authenticated`. Only
  `service_role`, via the two locked-down RPCs, can write them.
- **Host and identity are always server-derived.** `submit_action` sets
  `action.playerId` from `requireLobbyMembership(userId)` — never from
  the request body. `start_game` checks `host_id` from the database row,
  never a client-supplied flag.
- **Concurrency:** optimistic version CAS + idempotency ledger (see
  Architecture above) prevents duplicate votes, double elimination,
  double-processed timeouts, and lost updates under real concurrent load.
- **Team chat is actually private** — `messages` RLS scopes the `team`
  channel to players sharing the same `game_players.team`, not the whole
  lobby.

---

## 6. Tests

```
deno test tests/mafia.engine.test.ts
deno test tests/persistHelpers.unit.test.ts
deno test tests/concurrency.unit.test.ts
```
or all unit tests together:
```
deno test --allow-env tests/
```

- **`mafia.engine.test.ts`** — role distribution (5/8/12 players), mafia
  kill, doctor save, detective investigation, voting, tie handling
  (no elimination), mafia/citizen win conditions, dead-player action
  rejection, duplicate/self/invalid-target vote rejection, wrong-phase
  rejection, unauthorized-role rejection, unknown-action rejection.
- **`persistHelpers.unit.test.ts`** — public/secret state split
  correctness (including an explicit check that no role string is
  reachable from the public half), round-trip merge, RPC payload
  shaping.
- **`concurrency.unit.test.ts`** — a faithful mutex + idempotency-ledger
  simulation of the real `apply_game_outcome` algorithm: two valid
  concurrent votes, a losing writer retrying successfully, same-player
  double-tap, action-vs-timeout race, two timeout workers sharing a
  deterministic `request_id`, and duplicate-request retry.

**`tests/integration/rls.integration.test.ts`** is a runnable scaffold
for checks that need a live Supabase project and real user credentials
(direct `game_votes` insert rejection, cross-lobby access, role-read
isolation, `game_sessions.state`/`game_session_secrets` secret-leak
confirmation, concurrent HTTP calls, host-spoofing, duplicate-request-id
end-to-end, two-timeout-worker idempotency). Set the env vars documented
at the top of the file, then:
```
deno test --allow-net --allow-env tests/integration/rls.integration.test.ts
```

**I do not have network access in this environment**, so none of these
have actually been executed against Postgres — please run the full suite
before relying on this, especially the integration tests and the
transaction-rollback check noted inline as a manual/staging check.

---

## 7. Known simplifications (intentional, for MVP)

- `MAFIA_CHOOSE_TARGET` resolves by simple majority among submitted
  mafia votes; a genuine split with no majority resolves to whichever
  candidate the tally sort puts first. Fine for MVP — revisit if you want
  explicit mafia-consensus UX.
- Vote ties result in **no elimination** that round (classic house rule)
  rather than a random tiebreak, keeping outcomes fully deterministic and
  auditable.
- `process_timeouts` is a simple polling sweep, not a push-based
  scheduler — adequate at MVP traffic; the idempotency/version guarantees
  hold regardless of how often it's invoked or how many instances run.
- There is currently no `join_lobby` function — only the host is added to
  a lobby automatically (`create_lobby`). Other players joining an
  existing lobby (via public discovery or a private join code) needs a
  new function before the frontend step; flagging this here since it's a
  functionality gap rather than a bug.

---

## 8. What's deliberately not here yet

Voice/LiveKit, AI Game Master, AI Mission game modes, payments, ads,
friend system, public matchmaking UI. These are the next steps in the
roadmap, once this backend is verified against a live project.
