import React from 'react';
import { motion } from 'framer-motion';
import { Settings, Gamepad2 } from 'lucide-react';
import { Avatar } from '@components/player/Avatar';
import type { Achievement } from '@/types';

const achievements: Achievement[] = [
  { id: '1', name: 'First Blood', description: 'Win your first game', icon: '🩸', rarity: 'common' },
  { id: '2', name: 'Mafia Master', description: 'Win 10 games as Mafia', icon: '🎭', rarity: 'rare' },
  { id: '3', name: 'Detective', description: 'Correctly identify Mafia 5 times', icon: '🔍', rarity: 'epic' },
  { id: '4', name: 'Survivor', description: 'Survive 5 rounds as Citizen', icon: '🛡️', rarity: 'common' },
];

const recentGames = [
  { game: 'Mafia', result: 'win', date: '2h ago', xp: 150 },
  { game: 'AI Mission', result: 'win', date: '5h ago', xp: 50 },
  { game: 'Mafia', result: 'loss', date: '1d ago', xp: 80 },
];

const rarityColors = {
  common: 'border-white/10 bg-white/5',
  rare: 'border-blue-400/30 bg-blue-400/10',
  epic: 'border-purple-400/30 bg-purple-400/10',
  legendary: 'border-amber-400/30 bg-amber-400/10',
};

export const ProfileScreen: React.FC = () => {
  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <h1 className="font-bold">Profile</h1>
        <button className="p-2 -mr-2 rounded-xl hover:bg-background-tertiary transition-colors">
          <Settings size={20} />
        </button>
      </header>

      <div className="px-5 pt-5">
        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-background-secondary to-background-tertiary border border-white/[0.06] rounded-[24px] p-6 mb-6 text-center"
        >
          <div className="relative inline-block mb-4">
            <Avatar name="Anar" size="xl" isOnline gradient="from-amber-500 to-red-500" />
            <div className="absolute -bottom-1 -right-1 bg-background-primary rounded-full px-2 py-0.5 border border-white/10">
              <span className="text-xs font-bold text-accent-violet">Lv. 12</span>
            </div>
          </div>
          <h2 className="text-xl font-bold mb-1">Anar</h2>
          <p className="text-content-muted text-sm mb-4">@anar_gaming</p>

          <div className="grid grid-cols-4 gap-3">
            <div className="text-center">
              <div className="text-lg font-bold">47</div>
              <div className="text-[10px] text-content-muted uppercase">Games</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-semantic-success">32</div>
              <div className="text-[10px] text-content-muted uppercase">Wins</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-semantic-warning">5</div>
              <div className="text-[10px] text-content-muted uppercase">MVP</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-accent-violet">2.4k</div>
              <div className="text-[10px] text-content-muted uppercase">XP</div>
            </div>
          </div>
        </motion.div>

        {/* Favorite Game */}
        <div className="card flex items-center gap-4 mb-6">
          <div className="game-icon game-icon-popular w-12 h-12 text-xl">🕵️</div>
          <div className="flex-1">
            <div className="text-xs text-content-muted uppercase">Favorite Game</div>
            <div className="font-semibold">Mafia</div>
          </div>
          <Gamepad2 size={18} className="text-content-muted" />
        </div>

        {/* Achievements */}
        <section className="mb-6">
          <h3 className="section-title">Achievements</h3>
          <div className="grid grid-cols-2 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={cn(
                  'p-4 rounded-2xl border text-center',
                  rarityColors[ach.rarity]
                )}
              >
                <div className="text-3xl mb-2">{ach.icon}</div>
                <div className="font-semibold text-sm mb-1">{ach.name}</div>
                <div className="text-[10px] text-content-muted">{ach.description}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Games */}
        <section>
          <h3 className="section-title">Recent Games</h3>
          <div className="flex flex-col gap-2">
            {recentGames.map((game, i) => (
              <div key={i} className="card flex items-center gap-4">
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center text-lg',
                  game.result === 'win' ? 'bg-semantic-success/15' : 'bg-semantic-danger/15'
                )}>
                  {game.game === 'Mafia' ? '🕵️' : '🤖'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{game.game}</div>
                  <div className="text-xs text-content-muted">{game.date}</div>
                </div>
                <div className="text-right">
                  <div className={cn(
                    'text-xs font-bold uppercase',
                    game.result === 'win' ? 'text-semantic-success' : 'text-semantic-danger'
                  )}>
                    {game.result}
                  </div>
                  <div className="text-xs text-content-muted">+{game.xp} XP</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

// Need to import cn
import { cn } from '@lib/utils';
