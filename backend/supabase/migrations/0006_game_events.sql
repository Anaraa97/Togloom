-- 0006_game_events.sql
-- Append-only event log. Clients subscribe to this via Realtime and replay
-- it on reconnect. "visible_to" controls per-row read access (see RLS).
--   'public'          -> all lobby members can read
--   'role:<role>'      -> only players whose game_roles.role matches
--   'player:<player_id>' -> only that specific player

create table if not exists game_events (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  round int not null default 0,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  visible_to text not null default 'public',
  created_at timestamptz not null default now()
);

create index if not exists idx_game_events_lobby_created
  on game_events (lobby_id, created_at);
create index if not exists idx_game_events_lobby_round
  on game_events (lobby_id, round);
