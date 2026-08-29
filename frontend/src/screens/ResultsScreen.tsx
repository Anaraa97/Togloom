import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Trophy, RotateCcw, Home } from 'lucide-react';
import { Avatar } from '@components/player/Avatar';
import { PrimaryButton } from '@components/ui/PrimaryButton';

const mafiaWon = true;

const players = [
  { name: 'Anar', role: 'mafia', isAlive: true, score: 150, isMvp: true },
  { name: 'Shadow', role: 'citizen', isAlive: false, score: 80, isMvp: false },
  { name: 'Mystic', role: 'citizen', isAlive: false, score: 60, isMvp: false },
  { name: 'Nova', role: 'citizen', isAlive: false, score: 40, isMvp: false },
  { name: 'Phoenix', role: 'doctor', isAlive: false, score: 90, isMvp: false },
  { name: 'Viper', role: 'detective', isAlive: false, score: 70, isMvp: false },
];

export const ResultsScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 bg-background-primary">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 12 }}
        className={cn(
          'w-full text-center rounded-3xl p-10 mb-8 border-2',
          mafiaWon
            ? 'bg-gradient-to-br from-semantic-danger/10 to-orange-500/5 border-semantic-danger/20'
            : 'bg-gradient-to-br from-semantic-success/10 to-emerald-500/5 border-semantic-success/20'
        )}
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, -10, 0] }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-6xl mb-4"
        >
          {mafiaWon ? '🎭' : '🛡️'}
        </motion.div>
        <h1 className={cn(
          'text-4xl font-extrabold mb-2',
          mafiaWon ? 'text-semantic-danger' : 'text-semantic-success'
        )}>
          {mafiaWon ? 'MAFIA WINS' : 'CITIZENS WIN'}
        </h1>
        <p className="text-content-muted">
          {mafiaWon ? 'The Mafia has taken over the city.' : 'The citizens have restored peace.'}
        </p>
      </motion.div>

      {/* MVP */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="w-full bg-background-secondary border border-white/[0.06] rounded-2xl p-5 mb-6 flex items-center gap-4"
      >
        <div className="relative">
          <Avatar name="Anar" size="lg" gradient="from-amber-500 to-red-500" />
          <div className="absolute -top-2 -right-2 text-lg">👑</div>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold">Anar</span>
            <span className="badge badge-warning text-[10px]">MVP</span>
          </div>
          <div className="text-sm text-content-muted">Mafia • 150 pts</div>
        </div>
        <Trophy size={24} className="text-semantic-warning" />
      </motion.div>

      {/* Scoreboard */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="w-full mb-8"
      >
        <h3 className="font-bold mb-3">Final Scores</h3>
        <div className="flex flex-col gap-2">
          {players
            .sort((a, b) => b.score - a.score)
            .map((player, index) => (
              <div
                key={player.name}
                className="flex items-center gap-3 p-3 rounded-xl bg-background-secondary border border-white/[0.06]"
              >
                <span className="text-sm text-content-muted w-5">#{index + 1}</span>
                <Avatar name={player.name} size="sm" />
                <div className="flex-1">
                  <div className="font-semibold text-sm">{player.name}</div>
                  <div className="text-xs text-content-muted capitalize">{player.role}</div>
                </div>
                <span className="font-bold text-sm">{player.score} pts</span>
              </div>
            ))}
        </div>
      </motion.div>

      {/* Actions */}
      <div className="w-full flex flex-col gap-3">
        <PrimaryButton fullWidth size="lg" onClick={() => navigate('/lobby')}>
          <RotateCcw size={18} />
          Play Again
        </PrimaryButton>
        <PrimaryButton variant="secondary" fullWidth onClick={() => navigate('/home')}>
          <Home size={18} />
          Return Home
        </PrimaryButton>
      </div>
    </div>
  );
};

// Need to import cn
import { cn } from '@lib/utils';
