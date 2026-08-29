-- 0007_game_votes.sql
-- Day-phase elimination votes. One vote per player per round, enforced by
-- the unique constraint AND re-checked server-side in the engine.

create table if not exists game_votes (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public_lobbies(id) on delete cascade,
  round int not null,
  voter_id uuid not null references game_players(id) on delete cascade,
  target_id uuid not null references game_players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lobby_id, round, voter_id)
);

create index if not exists idx_game_votes_lobby_round on game_votes (lobby_id, round);
