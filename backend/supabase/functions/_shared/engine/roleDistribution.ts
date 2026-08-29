// _shared/engine/roleDistribution.ts
//
// Sensible role counts by player count. Kept as a small, isolated table +
// function so tuning it later doesn't touch game logic elsewhere.
//
// Rule of thumb: mafia is roughly floor(playerCount / 4), min 1;
// detective and doctor are included once the lobby is >= 5 players;
// everyone else is a citizen.

export interface RoleCounts {
  mafia: number;
  detective: number;
  doctor: number;
  citizen: number;
}

export function getRoleDistribution(playerCount: number): RoleCounts {
  if (playerCount < 5) {
    throw new Error("Mafia requires at least 5 players");
  }
  if (playerCount > 12) {
    throw new Error("Mafia supports at most 12 players");
  }

  const mafia = Math.max(1, Math.floor(playerCount / 4));
  const detective = 1;
  const doctor = 1;
  const citizen = playerCount - mafia - detective - doctor;

  if (citizen < 0) {
    throw new Error("Invalid role distribution for player count " + playerCount);
  }

  return { mafia, detective, doctor, citizen };
}

/**
 * Deterministic-shape, randomized-assignment role list generator.
 * Returns an array of roles (length === playerCount) to be shuffled and
 * zipped with players by the caller. Kept separate from shuffling so the
 * distribution logic itself is trivially testable without randomness.
 */
export function buildRolePool(playerCount: number): string[] {
  const { mafia, detective, doctor, citizen } = getRoleDistribution(playerCount);
  const pool: string[] = [];
  for (let i = 0; i < mafia; i++) pool.push("mafia");
  for (let i = 0; i < detective; i++) pool.push("detective");
  for (let i = 0; i < doctor; i++) pool.push("doctor");
  for (let i = 0; i < citizen; i++) pool.push("citizen");
  return pool;
}

/** Fisher-Yates shuffle. Pass a custom rng for deterministic tests. */
export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
