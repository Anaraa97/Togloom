-- 0010_security_and_concurrency_fixes.sql
--
-- Fixes from security/correctness audit:
--   1. Remove direct client INSERT on game_votes (votes must go through
--      submit_action only).
--   2. Add an optimistic-concurrency version column to game_sessions so
--      concurrent writers (two actions, or an action racing a timeout)
--      can't silently lose an update.
--   3. Scope 'team' channel messages to actual teammates instead of the
--      whole lobby.
--   4. Make profiles' update policy's WITH CHECK explicit instead of
--      relying on Postgres's implicit default.

-- ── 1. game_votes: remove client insert capability ─────────────────────
drop policy if exists game_votes_insert_own_only on game_votes;
-- SELECT policy is unchanged (lobby members can still see cast votes).
-- All inserts now happen exclusively via submit_action using the
-- service role, which bypasses RLS by design.

-- ── 2. Optimistic concurrency for game_sessions ─────────────────────────
alter table game_sessions
  add column if not exists version int not null default 1;

-- ── 3. Fix team-channel privacy leak ────────────────────────────────────
drop policy if exists messages_select_authorized on messages;
drop policy if exists messages_insert_authorized on messages;

create or replace function current_player_team(p_lobby_id uuid)
returns text as $$
  select team from game_players
  where lobby_id = p_lobby_id and user_id = auth.uid()
  limit 1;
$$ language sql stable security definer;

create policy messages_select_authorized on messages
  for select using (
    is_lobby_member(lobby_id)
    and (
      channel in ('lobby', 'day')
      or (channel = 'mafia' and current_player_role(lobby_id) = 'mafia')
      or (
        channel = 'team'
        and exists (
          select 1 from game_players sender_gp
          where sender_gp.lobby_id = messages.lobby_id
            and sender_gp.user_id = messages.sender_id
            and sender_gp.team is not null
            and sender_gp.team = current_player_team(messages.lobby_id)
        )
      )
    )
  );

create policy messages_insert_authorized on messages
  for insert with check (
    sender_id = auth.uid()
    and is_lobby_member(lobby_id)
    and (
      channel in ('lobby', 'day')
      or (channel = 'mafia' and current_player_role(lobby_id) = 'mafia')
      or (channel = 'team' and current_player_team(lobby_id) is not null)
    )
  );

-- ── 4. Explicit WITH CHECK on profiles update ───────────────────────────
drop policy if exists profiles_update_own on profiles;

create policy profiles_update_own on profiles
  for update
  using (id = auth.uid())
  with check (id = auth.uid());
