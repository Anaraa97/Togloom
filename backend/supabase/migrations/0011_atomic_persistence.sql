-- 0011_atomic_persistence.sql
--
-- Fixes from this hardening pass:
--   1. game_sessions.state must never hold secret data (roles, in-progress
--      night targets) since it's RLS-readable by every lobby member.
--      Secret engine data now lives in game_session_secrets, a table with
--      RLS enabled and ZERO policies for anon/authenticated — meaning it
--      is completely unreachable by any client, by default-deny.
--   2. All authoritative writes for one game-outcome (session, events,
--      players, roles, vote audit, lobby status) now happen inside a
--      single Postgres transaction via apply_game_outcome(...), so a
--      mid-way failure rolls back everything instead of leaving a
--      partially-applied state.
--   3. Idempotency: action_requests remembers the response for a given
--      (lobby_id, request_id) so a client retry (or two timeout workers
--      racing on the same deterministic request_id) gets back the exact
--      prior result instead of reprocessing or getting a confusing
--      false conflict.
--
-- Both RPCs are SECURITY DEFINER and EXECUTE is revoked from everyone
-- except service_role — normal clients (anon/authenticated) cannot call
-- them at all, let alone pass arbitrary state. The Edge Function remains
-- the only trusted entry point; these functions only ever receive
-- server-computed, already-validated outcome data.

-- ── Secret engine state (never RLS-readable) ────────────────────────────
create table if not exists game_session_secrets (
  lobby_id uuid primary key references public_lobbies(id) on delete cascade,
  secret_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table game_session_secrets enable row level security;
-- Intentionally NO policies for anon/authenticated: RLS default-denies
-- every command for those roles. Only service_role (which bypasses RLS)
-- or a SECURITY DEFINER function can touch this table.

-- ── Idempotency ledger ───────────────────────────────────────────────────
create table if not exists action_requests (
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  request_id text not null,
  response jsonb,
  created_at timestamptz not null default now(),
  primary key (lobby_id, request_id)
);

alter table action_requests enable row level security;
-- Also intentionally no client policies — clients never read/write this
-- table directly, they only see its effect via the RPC's return value.

-- ── apply_game_outcome: the atomic write path for submit_action AND
--    process_timeouts ──────────────────────────────────────────────────
create or replace function apply_game_outcome(
  p_lobby_id uuid,
  p_request_id text,
  p_expected_version int,
  p_new_phase text,
  p_new_round int,
  p_public_state jsonb,
  p_secret_state jsonb,
  p_events jsonb,             -- jsonb array of {type, payload, visible_to}
  p_player_updates jsonb,     -- jsonb array of {player_id, is_alive, score}
  p_dead_role_player_ids uuid[],
  p_vote jsonb,               -- {voter_id, target_id} or null
  p_game_ended boolean
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing record;
  v_current_version int;
  v_response jsonb;
  v_event jsonb;
  v_player jsonb;
  v_inserted boolean;
begin
  -- ── Idempotency fast-path ──────────────────────────────────────────
  -- Claim this request_id. If it already exists, either return the
  -- cached response (prior attempt completed) or block on the row lock
  -- until the in-flight attempt commits and sets it (handles two
  -- identical concurrent retries / two timeout workers with the same
  -- deterministic request_id).
  insert into action_requests (lobby_id, request_id, response)
  values (p_lobby_id, p_request_id, null)
  on conflict (lobby_id, request_id) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    select * into v_existing from action_requests
      where lobby_id = p_lobby_id and request_id = p_request_id
      for update;
    if v_existing.response is not null then
      return v_existing.response; -- exact prior result, nothing reprocessed
    end if;
    -- response is null only if we're racing an in-flight attempt that
    -- hasn't committed yet; the FOR UPDATE above already waited for it,
    -- so by now it must be set. Re-read once more to be safe.
    select response into v_response from action_requests
      where lobby_id = p_lobby_id and request_id = p_request_id;
    if v_response is not null then
      return v_response;
    end if;
    -- Extremely unlikely fallthrough (the other transaction rolled back
    -- without setting a response) — treat as claimable and continue.
  end if;

  -- ── Version check (row-locked, serializes concurrent writers for
  --    this lobby) ────────────────────────────────────────────────────
  select version into v_current_version from game_sessions
    where lobby_id = p_lobby_id
    for update;

  if v_current_version is null then
    v_response := jsonb_build_object('status', 'error', 'message', 'Session not found');
    update action_requests set response = v_response
      where lobby_id = p_lobby_id and request_id = p_request_id;
    return v_response;
  end if;

  if v_current_version is distinct from p_expected_version then
    v_response := jsonb_build_object('status', 'conflict');
    update action_requests set response = v_response
      where lobby_id = p_lobby_id and request_id = p_request_id;
    return v_response;
  end if;

  -- ── Apply the outcome atomically ────────────────────────────────────
  update game_sessions
    set phase = p_new_phase,
        round = p_new_round,
        state = p_public_state,
        phase_started_at = now(),
        version = version + 1
    where lobby_id = p_lobby_id;

  insert into game_session_secrets (lobby_id, secret_data, updated_at)
  values (p_lobby_id, p_secret_state, now())
  on conflict (lobby_id) do update
    set secret_data = excluded.secret_data, updated_at = now();

  for v_event in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb))
  loop
    insert into game_events (lobby_id, round, type, payload, visible_to)
    values (
      p_lobby_id,
      p_new_round,
      v_event ->> 'type',
      coalesce(v_event -> 'payload', '{}'::jsonb),
      coalesce(v_event ->> 'visible_to', 'public')
    );
  end loop;

  for v_player in select * from jsonb_array_elements(coalesce(p_player_updates, '[]'::jsonb))
  loop
    update game_players
      set is_alive = (v_player ->> 'is_alive')::boolean,
          score = (v_player ->> 'score')::int
      where id = (v_player ->> 'player_id')::uuid
        and lobby_id = p_lobby_id; -- defense-in-depth: never touch another lobby's row
  end loop;

  if p_dead_role_player_ids is not null and array_length(p_dead_role_player_ids, 1) > 0 then
    update game_roles set is_alive = false
      where player_id = any(p_dead_role_player_ids) and lobby_id = p_lobby_id;
  end if;

  if p_vote is not null then
    insert into game_votes (lobby_id, round, voter_id, target_id)
    values (
      p_lobby_id,
      p_new_round,
      (p_vote ->> 'voter_id')::uuid,
      (p_vote ->> 'target_id')::uuid
    )
    on conflict (lobby_id, round, voter_id) do nothing;
  end if;

  if p_game_ended then
    update public_lobbies set status = 'finished' where id = p_lobby_id;
  end if;

  v_response := jsonb_build_object('status', 'ok', 'phase', p_new_phase, 'version', p_expected_version + 1);
  update action_requests set response = v_response
    where lobby_id = p_lobby_id and request_id = p_request_id;

  return v_response;
exception
  when others then
    -- Any error rolls back the ENTIRE transaction, including the
    -- action_requests claim row above — so a retry with the same
    -- request_id will see no row and can cleanly try again. Nothing is
    -- left partially applied. Log server-side, never expose internals.
    raise warning 'apply_game_outcome failed for lobby %: %', p_lobby_id, sqlerrm;
    return jsonb_build_object('status', 'error', 'message', 'Internal error');
end;
$$;

revoke all on function apply_game_outcome from public;
revoke all on function apply_game_outcome from anon, authenticated;
grant execute on function apply_game_outcome to service_role;

-- ── start_game_session: atomic game-start path ──────────────────────────
create or replace function start_game_session(
  p_lobby_id uuid,
  p_new_phase text,
  p_new_round int,
  p_public_state jsonb,
  p_secret_state jsonb,
  p_events jsonb,
  p_role_assignments jsonb -- jsonb array of {player_id, role}
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed record;
  v_event jsonb;
  v_role jsonb;
begin
  -- Atomic claim: only the first caller to find status = 'lobby' wins.
  update public_lobbies
    set status = 'in_progress'
    where id = p_lobby_id and status = 'lobby'
    returning id into v_claimed;

  if v_claimed is null then
    return jsonb_build_object('status', 'conflict', 'message', 'Game already started or finished');
  end if;

  update game_sessions
    set phase = p_new_phase,
        round = p_new_round,
        state = p_public_state,
        phase_started_at = now(),
        version = 1
    where lobby_id = p_lobby_id;

  insert into game_session_secrets (lobby_id, secret_data, updated_at)
  values (p_lobby_id, p_secret_state, now())
  on conflict (lobby_id) do update
    set secret_data = excluded.secret_data, updated_at = now();

  for v_event in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb))
  loop
    insert into game_events (lobby_id, round, type, payload, visible_to)
    values (
      p_lobby_id,
      p_new_round,
      v_event ->> 'type',
      coalesce(v_event -> 'payload', '{}'::jsonb),
      coalesce(v_event ->> 'visible_to', 'public')
    );
  end loop;

  for v_role in select * from jsonb_array_elements(coalesce(p_role_assignments, '[]'::jsonb))
  loop
    insert into game_roles (lobby_id, player_id, role, is_alive)
    values (p_lobby_id, (v_role ->> 'player_id')::uuid, v_role ->> 'role', true);
  end loop;

  return jsonb_build_object('status', 'ok', 'phase', p_new_phase);
exception
  when others then
    raise warning 'start_game_session failed for lobby %: %', p_lobby_id, sqlerrm;
    return jsonb_build_object('status', 'error', 'message', 'Internal error');
end;
$$;

revoke all on function start_game_session from public;
revoke all on function start_game_session from anon, authenticated;
grant execute on function start_game_session to service_role;
