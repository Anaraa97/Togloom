import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, Settings, ChevronRight } from 'lucide-react';
import { Avatar } from '@components/player/Avatar';
import { GameCard } from '@components/cards/GameCard';
import { LobbyCard } from '@components/cards/LobbyCard';
import type { GameType } from '@/types';

const popularGames: GameType[] = [
  { id: 'mafia', name: 'Mafia', description: 'Classic social deduction game', icon: '🕵️', category: 'popular', max_players: 12, min_players: 5, is_playable: true },
  { id: 'police-thief', name: 'Police vs Thief', description: 'Catch the thieves!', icon: '🚔', category: 'popular', max_players: 10, min_players: 4, is_playable: false, coming_soon: true },
  { id: 'word-relay', name: 'Word Relay', description: 'Chain words together', icon: '🔤', category: 'popular', max_players: 8, min_players: 2, is_playable: false, coming_soon: true },
  { id: 'charades', name: 'Charades', description: 'Act it out', icon: '🎭', category: 'popular', max_players: 12, min_players: 4, is_playable: false, coming_soon: true },
];

const aiGames: GameType[] = [
  { id: 'ai-mission', name: 'AI Mission', description: 'AI-generated challenges tailored to you', icon: '🤖', category: 'ai', max_players: 8, min_players: 2, is_playable: true },
  { id: 'random-challenge', name: 'Random Challenge', description: 'Unexpected AI challenges', icon: '🎲', category: 'ai', max_players: 6, min_players: 2, is_playable: true },
  { id: 'team-challenge', name: 'Team Challenge', description: 'AI team-based missions', icon: '👥', category: 'ai', max_players: 8, min_players: 4, is_playable: true },
];

const mockLobbies = [
  { id: '1', game_id: 'mafia', host_id: 'u1', code: 'A7K92P', privacy: 'public' as const, max_players: 12, status: 'waiting' as const, voice_enabled: true, language: 'en', created_at: new Date().toISOString(), host_name: 'ShadowKing', game_name: 'Mafia Night', game_icon: '🕵️', player_count: 6 },
  { id: '2', game_id: 'ai-mission', host_id: 'u2', code: 'B3M81Q', privacy: 'public' as const, max_players: 8, status: 'waiting' as const, voice_enabled: true, language: 'en', created_at: new Date().toISOString(), host_name: 'AI_Master', game_name: 'AI Challenge Room', game_icon: '🤖', player_count: 3 },
];

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar name="Anar" size="sm" isOnline gradient="from-amber-500 to-red-500" />
          <div>
            <div className="font-semibold text-sm">Anar</div>
            <div className="text-xs text-content-muted">Level 12</div>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="p-2 rounded-xl hover:bg-background-tertiary transition-colors text-content-secondary">
            <Bell size={20} />
          </button>
          <button className="p-2 rounded-xl hover:bg-background-tertiary transition-colors text-content-secondary">
            <Settings size={20} />
          </button>
        </div>
      </header>

      <div className="px-5 pt-5">
        {/* Hero */}
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold mb-5"
        >
          What are we playing<br />
          <span className="bg-gradient-to-br from-accent-violet-glow to-accent-cyan-glow bg-clip-text text-transparent">
            today?
          </span>
        </motion.h2>

        {/* Main Cards */}
        <div className="flex flex-col gap-4 mb-8">
          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/create')}
            className="card-game cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="game-icon game-icon-popular">🎮</div>
              <div className="flex-1">
                <h3 className="font-bold text-[1.15rem] mb-1">Popular Games</h3>
                <p className="text-content-muted text-sm">Play games everyone already knows</p>
              </div>
              <ChevronRight size={20} className="text-content-muted" />
            </div>
          </motion.div>

          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/create')}
            className="card-game card-ai cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="game-icon game-icon-ai">🤖</div>
              <div className="flex-1">
                <h3 className="font-bold text-[1.15rem] mb-1">AI Games</h3>
                <p className="text-content-muted text-sm">Let AI create the game for you</p>
              </div>
              <ChevronRight size={20} className="text-content-muted" />
            </div>
          </motion.div>
        </div>

        {/* Continue Playing */}
        <section className="mb-8">
          <h3 className="section-title">Continue Playing</h3>
          <div
            onClick={() => navigate('/lobby')}
            className="card flex items-center gap-4 cursor-pointer"
          >
            <div className="game-icon game-icon-popular w-12 h-12 text-xl">🕵️</div>
            <div className="flex-1">
              <div className="font-semibold">Mafia</div>
              <div className="text-xs text-content-muted">Round 2 • 6 players</div>
            </div>
            <span className="badge badge-warning">Live</span>
          </div>
        </section>

        {/* Popular Games */}
        <section className="mb-8">
          <h3 className="section-title">Popular Games</h3>
          <div className="scroll-h -mx-5 px-5">
            {popularGames.map((game) => (
              <div key={game.id} className="min-w-[140px]">
                <GameCard game={game} onClick={() => game.is_playable && navigate('/lobby')} />
              </div>
            ))}
          </div>
        </section>

        {/* AI Games */}
        <section className="mb-8">
          <h3 className="section-title">AI Games</h3>
          <div className="scroll-h -mx-5 px-5">
            {aiGames.map((game) => (
              <div key={game.id} className="min-w-[160px]">
                <GameCard game={game} onClick={() => navigate('/ai-mission')} />
              </div>
            ))}
          </div>
        </section>

        {/* Public Games */}
        <section>
          <h3 className="section-title">Public Games</h3>
          <div className="flex flex-col gap-3">
            {mockLobbies.map((lobby) => (
              <LobbyCard
                key={lobby.id}
                lobby={lobby}
                onJoin={() => navigate('/lobby')}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
