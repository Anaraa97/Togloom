-- 0002_public_lobbies.sql
-- Game lobbies (groups). "public_lobbies" holds both public and private lobbies;
-- visibility controls whether it appears in discovery.

create table if not exists public_lobbies (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles(id),
  category text not null check (category in ('popular', 'ai')),
  visibility text not null check (visibility in ('public', 'private')),
  game_type text not null,                 -- 'mafia' for MVP
  join_code text unique,                   -- 6-char code, required if visibility = 'private'
  status text not null default 'lobby'
    check (status in ('lobby', 'in_progress', 'finished')),
  max_players int not null default 12 check (max_players between 2 and 20),
  min_players int not null default 5 check (min_players >= 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_private_has_code
    check (visibility = 'public' or join_code is not null)
);

create index if not exists idx_lobbies_status_visibility
  on public_lobbies (status, visibility);
create index if not exists idx_lobbies_join_code on public_lobbies (join_code);
create index if not exists idx_lobbies_host on public_lobbies (host_id);

create trigger trg_lobbies_updated_at
before update on public_lobbies
for each row execute function set_updated_at();

-- Generates a random 6-character uppercase alphanumeric join code.
create or replace function generate_join_code()
returns text as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no 0/O/1/I to avoid confusion
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(chars, floor(random() * length(chars))::int + 1, 1);
  end loop;
  return result;
end;
$$ language plpgsql volatile;
