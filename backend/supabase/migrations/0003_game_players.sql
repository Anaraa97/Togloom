-- 0003_game_players.sql
-- Membership of a user in a lobby, plus public-facing player state.
-- Never stores secret role here (see game_roles).

create table if not exists game_players (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  user_id uuid not null references profiles(id),
  ready boolean not null default false,
  mic_status text not null default 'off' check (mic_status in ('off', 'on', 'muted')),
  connection_status text not null default 'connected'
    check (connection_status in ('connected', 'disconnected', 'reconnecting')),
  is_alive boolean not null default true,
  score int not null default 0,
  team text,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  unique (lobby_id, user_id)
);

create index if not exists idx_game_players_lobby on game_players (lobby_id);
create index if not exists idx_game_players_user on game_players (user_id);
