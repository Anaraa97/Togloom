import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Zap, SkipForward, CheckCircle2 } from 'lucide-react';
import { GameTimer } from '@components/game/GameTimer';
import { PrimaryButton } from '@components/ui/PrimaryButton';
import type { AIMission } from '@/types';

const mockMission: AIMission = {
  id: '1',
  challenge: 'Make another player laugh within 30 seconds without using words.',
  difficulty: 'hard',
  time_limit: 30,
  reward_xp: 50,
  category: 'social',
};

export const AIMissionScreen: React.FC = () => {
  const navigate = useNavigate();
  const [mission] = useState<AIMission>(mockMission);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSkipped, setIsSkipped] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background-primary">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <Sparkles size={18} className="text-semantic-ai" />
          <h1 className="font-bold text-lg gradient-text-ai">AI MISSION</h1>
        </div>
        <p className="text-content-muted text-xs">AI-generated challenge</p>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        {/* Difficulty Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <span className={cn(
            'badge text-[10px] uppercase tracking-wider',
            mission.difficulty === 'easy' && 'badge-success',
            mission.difficulty === 'medium' && 'badge-warning',
            mission.difficulty === 'hard' && 'badge-private',
            mission.difficulty === 'extreme' && 'badge-ai'
          )}>
            <Zap size={10} />
            {mission.difficulty}
          </span>
        </motion.div>

        {/* Challenge Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="w-full max-w-md bg-gradient-to-br from-background-secondary to-background-tertiary border border-semantic-ai/20 rounded-[24px] p-8 mb-8 relative overflow-hidden"
        >
          {/* Glow effect */}
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-semantic-ai/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl" />

          <div className="relative z-10 text-center">
            <div className="text-5xl mb-6">🎯</div>
            <p className="text-xl font-semibold leading-relaxed mb-6">
              "{mission.challenge}"
            </p>
            
            <div className="flex items-center justify-center gap-6 text-sm text-content-muted">
              <span className="flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {mission.time_limit}s
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                +{mission.reward_xp} XP
              </span>
            </div>
          </div>
        </motion.div>

        {/* Timer */}
        {!isCompleted && !isSkipped && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-8"
          >
            <GameTimer
              duration={mission.time_limit}
              onComplete={() => setIsSkipped(true)}
              warningThreshold={10}
            />
          </motion.div>
        )}

        {/* Success State */}
        {isCompleted && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center mb-8"
          >
            <CheckCircle2 size={64} className="text-semantic-success mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-semantic-success mb-1">Mission Complete!</h2>
            <p className="text-content-muted">+{mission.reward_xp} XP earned</p>
          </motion.div>
        )}

        {/* Skip State */}
        {isSkipped && !isCompleted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mb-8 text-content-muted"
          >
            <p>Time's up! Mission failed.</p>
          </motion.div>
        )}

        {/* Actions */}
        <div className="w-full max-w-md flex flex-col gap-3">
          {!isCompleted && !isSkipped && (
            <>
              <PrimaryButton
                fullWidth
                size="lg"
                variant="ai"
                onClick={() => setIsCompleted(true)}
              >
                <CheckCircle2 size={18} />
                Complete
              </PrimaryButton>
              <PrimaryButton
                variant="ghost"
                fullWidth
                onClick={() => setIsSkipped(true)}
              >
                <SkipForward size={18} />
                Skip
              </PrimaryButton>
            </>
          )}

          {(isCompleted || isSkipped) && (
            <PrimaryButton fullWidth size="lg" onClick={() => navigate('/home')}>
              Continue
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
};

// Need to import cn
import { cn } from '@lib/utils';
