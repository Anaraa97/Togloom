// User & Auth
export interface User {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  level: number;
  xp: number;
  games_played: number;
  wins: number;
  mvp_count: number;
  favorite_game?: string;
  created_at: string;
}

// Game Types
export type GameCategory = 'popular' | 'ai';
export type GameStatus = 'waiting' | 'in_progress' | 'finished';
export type PrivacyType = 'public' | 'private';

export interface GameType {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: GameCategory;
  max_players: number;
  min_players: number;
  is_playable: boolean;
  coming_soon?: boolean;
}

export interface GameGroup {
  id: string;
  game_id: string;
  host_id: string;
  code: string;
  privacy: PrivacyType;
  max_players: number;
  status: GameStatus;
  voice_enabled: boolean;
  language: string;
  created_at: string;
}

// Player
export type PlayerStatus = 'online' | 'offline' | 'ready' | 'not_ready';
export type PlayerRole = 'mafia' | 'detective' | 'doctor' | 'citizen' | 'spectator';

export interface Player {
  id: string;
  user_id: string;
  username: string;
  avatar_url?: string;
  status: PlayerStatus;
  is_host: boolean;
  is_speaking: boolean;
  is_muted: boolean;
  role?: PlayerRole;
  is_alive: boolean;
  joined_at: string;
}

// Voice
export interface VoiceState {
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
}

// AI
export interface AIMessage {
  id: string;
  type: 'narrative' | 'instruction' | 'result' | 'system';
  content: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

// Mafia Game State
export type MafiaPhase = 'night' | 'day' | 'voting' | 'results';

export interface MafiaGameState {
  phase: MafiaPhase;
  round: number;
  time_remaining: number;
  players: Player[];
  messages: AIMessage[];
  votes: Record<string, string>;
  eliminated_players: string[];
}

// AI Mission
export interface AIMission {
  id: string;
  challenge: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'extreme';
  time_limit: number;
  reward_xp: number;
  category: string;
}

// Achievements
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked_at?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}
