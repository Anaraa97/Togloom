-- 0009_rls_policies.sql
--
-- Core security rule: normal (anon/authenticated) clients can READ what
-- they're entitled to, but can almost never WRITE game-critical rows.
-- All game-state mutation goes through Edge Functions using the
-- SUPABASE SERVICE ROLE, which bypasses RLS by design. This file only
-- constrains the anon/authenticated roles.

alter table profiles          enable row level security;
alter table public_lobbies    enable row level security;
alter table game_players      enable row level security;
alter table game_roles        enable row level security;
alter table game_sessions     enable row level security;
alter table game_events       enable row level security;
alter table game_votes        enable row level security;
alter table teams             enable row level security;
alter table messages          enable row level security;

-- Helper: is auth.uid() a member (any status) of a given lobby?
create or replace function is_lobby_member(p_lobby_id uuid)
returns boolean as $$
  select exists (
    select 1 from game_players
    where lobby_id = p_lobby_id and user_id = auth.uid()
  );
$$ language sql stable security definer;

-- Helper: current user's game_players.id within a lobby (or null)
create or replace function current_player_id(p_lobby_id uuid)
returns uuid as $$
  select id from game_players
  where lobby_id = p_lobby_id and user_id = auth.uid()
  limit 1;
$$ language sql stable security definer;

-- Helper: current user's role in a lobby (or null if not assigned / not visible)
create or replace function current_player_role(p_lobby_id uuid)
returns text as $$
  select gr.role from game_roles gr
  join game_players gp on gp.id = gr.player_id
  where gp.lobby_id = p_lobby_id and gp.user_id = auth.uid()
  limit 1;
$$ language sql stable security definer;

-- ─────────────────────────────────────────────────────────────
-- profiles: readable by anyone (usernames/avatars are not secret),
-- writable only by the owner.
-- ─────────────────────────────────────────────────────────────
create policy profiles_select_all on profiles
  for select using (true);

create policy profiles_update_own on profiles
  for update using (id = auth.uid());

create policy profiles_insert_own on profiles
  for insert with check (id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- public_lobbies: public rows visible to everyone; private rows
-- visible only to members (join must happen via Edge Function that
-- checks join_code, which then creates a game_players row).
-- No client-side insert/update — lobby creation/host actions go
-- through Edge Functions so host_id and status can be trusted.
-- ─────────────────────────────────────────────────────────────
create policy lobbies_select_public on public_lobbies
  for select using (
    visibility = 'public' or is_lobby_member(id) or host_id = auth.uid()
  );

-- No insert/update/delete policies for authenticated role -> all blocked
-- by default once RLS is enabled. Only the service role (Edge Functions)
-- can write, since it bypasses RLS entirely.

-- ─────────────────────────────────────────────────────────────
-- game_players: any lobby member can see the (non-secret) player list.
-- Clients may NOT insert/update directly — joining, ready-toggling,
-- and score changes all go through Edge Functions.
-- ─────────────────────────────────────────────────────────────
create policy game_players_select_lobby_members on game_players
  for select using (is_lobby_member(lobby_id));

-- ─────────────────────────────────────────────────────────────
-- game_roles: THE critical rule. A player may only ever read their
-- own role row. No client writes at all.
-- ─────────────────────────────────────────────────────────────
create policy game_roles_select_own_only on game_roles
  for select using (
    player_id = current_player_id(lobby_id)
  );

-- ─────────────────────────────────────────────────────────────
-- game_sessions: any lobby member can read current phase/state.
-- No client writes — phase transitions are server-only.
-- ─────────────────────────────────────────────────────────────
create policy game_sessions_select_lobby_members on game_sessions
  for select using (is_lobby_member(lobby_id));

-- ─────────────────────────────────────────────────────────────
-- game_events: lobby members can read events visible to them.
--   'public'              -> everyone in the lobby
--   'role:<role>'          -> only players with that current role
--   'player:<player_id>'   -> only that specific player
-- No client writes — the engine (service role) is the only writer.
-- ─────────────────────────────────────────────────────────────
create policy game_events_select_authorized on game_events
  for select using (
    is_lobby_member(lobby_id)
    and (
      visible_to = 'public'
      or visible_to = 'role:' || coalesce(current_player_role(lobby_id), '__none__')
      or visible_to = 'player:' || coalesce(current_player_id(lobby_id)::text, '__none__')
    )
  );

-- ─────────────────────────────────────────────────────────────
-- game_votes: lobby members can see who voted for whom (public info
-- once cast, matching in-person Mafia norms during Day). Insert is
-- allowed directly by the voter themselves BUT the engine additionally
-- re-validates (alive, phase, no duplicate) inside submit_action before
-- trusting any vote row when tallying — this policy alone is not
-- sufficient authorization, it only prevents impersonating another voter.
-- ─────────────────────────────────────────────────────────────
create policy game_votes_select_lobby_members on game_votes
  for select using (is_lobby_member(lobby_id));

create policy game_votes_insert_own_only on game_votes
  for insert with check (
    voter_id = current_player_id(lobby_id)
  );

-- In practice we route voting through submit_action (service role) too,
-- so that phase/alive checks are centralized in one place. This direct
-- insert policy is kept narrow as defense-in-depth, not the primary path.

-- ─────────────────────────────────────────────────────────────
-- teams: readable by lobby members, no client writes.
-- ─────────────────────────────────────────────────────────────
create policy teams_select_lobby_members on teams
  for select using (is_lobby_member(lobby_id));

-- ─────────────────────────────────────────────────────────────
-- messages: lobby members can read messages in channels they're
-- entitled to; only mafia members can read/post to the 'mafia' channel.
-- ─────────────────────────────────────────────────────────────
create policy messages_select_authorized on messages
  for select using (
    is_lobby_member(lobby_id)
    and (
      channel in ('lobby', 'day', 'team')
      or (channel = 'mafia' and current_player_role(lobby_id) = 'mafia')
    )
  );

create policy messages_insert_authorized on messages
  for insert with check (
    sender_id = auth.uid()
    and is_lobby_member(lobby_id)
    and (
      channel in ('lobby', 'day', 'team')
      or (channel = 'mafia' and current_player_role(lobby_id) = 'mafia')
    )
  );
