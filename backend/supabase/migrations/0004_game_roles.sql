-- 0004_game_roles.sql
-- Secret role assignment. A player must NEVER be able to read another
-- player's row here. See 0009_rls_policies.sql for the enforcement.

create table if not exists game_roles (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  player_id uuid not null references game_players(id) on delete cascade,
  role text not null check (role in ('mafia', 'citizen', 'detective', 'doctor')),
  is_alive boolean not null default true,
  created_at timestamptz not null default now(),
  unique (player_id)
);

create index if not exists idx_game_roles_lobby on game_roles (lobby_id);
create index if not exists idx_game_roles_player on game_roles (player_id);
