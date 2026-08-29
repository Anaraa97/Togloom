-- 0008_teams_messages.sql

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  name text not null
);

create index if not exists idx_teams_lobby on teams (lobby_id);

-- channel: 'lobby' (pre-game), 'day' (all living players), 'mafia' (mafia-only at night)
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  channel text not null default 'lobby' check (channel in ('lobby', 'day', 'mafia', 'team')),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_lobby_channel_created
  on messages (lobby_id, channel, created_at);
