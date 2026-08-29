-- 0005_game_sessions.sql
-- One active session per lobby. Holds the authoritative phase/state.
-- Only ever written by Edge Functions (service role) — see RLS migration.

create table if not exists game_sessions (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null unique references public_lobbies(id) on delete cascade,
  phase text not null default 'LOBBY',
  round int not null default 0,
  phase_started_at timestamptz,
  phase_duration_seconds int,
  phase_ends_at timestamptz,
  state jsonb not null default '{}'::jsonb,   -- engine-specific working state
  updated_at timestamptz not null default now()
);

create index if not exists idx_game_sessions_lobby on game_sessions (lobby_id);
create index if not exists idx_game_sessions_phase_ends on game_sessions (phase_ends_at);

create trigger trg_game_sessions_updated_at
before update on game_sessions
for each row execute function set_updated_at();
