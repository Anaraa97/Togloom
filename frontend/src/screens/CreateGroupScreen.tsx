import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { PrimaryButton } from '@components/ui/PrimaryButton';
import { GameCard } from '@components/cards/GameCard';
import { cn } from '@lib/utils';
import type { GameType, PrivacyType } from '@/types';

const popularGames: GameType[] = [
  { id: 'mafia', name: 'Mafia', description: 'Classic social deduction', icon: '🕵️', category: 'popular', max_players: 12, min_players: 5, is_playable: true },
  { id: 'police-thief', name: 'Police vs Thief', description: 'Catch the thieves', icon: '🚔', category: 'popular', max_players: 10, min_players: 4, is_playable: false, coming_soon: true },
  { id: 'word-relay', name: 'Word Relay', description: 'Chain words', icon: '🔤', category: 'popular', max_players: 8, min_players: 2, is_playable: false, coming_soon: true },
  { id: 'charades', name: 'Charades', description: 'Act it out', icon: '🎭', category: 'popular', max_players: 12, min_players: 4, is_playable: false, coming_soon: true },
  { id: 'truth-dare', name: 'Truth or Dare', description: 'Classic party game', icon: '😈', category: 'popular', max_players: 10, min_players: 3, is_playable: false, coming_soon: true },
  { id: 'werewolf', name: 'Werewolf', description: 'Find the werewolves', icon: '🐺', category: 'popular', max_players: 12, min_players: 6, is_playable: false, coming_soon: true },
  { id: 'guess-character', name: 'Guess the Character', description: 'Who am I?', icon: '❓', category: 'popular', max_players: 8, min_players: 2, is_playable: false, coming_soon: true },
];

const aiGames: GameType[] = [
  { id: 'ai-mission', name: 'AI Mission', description: 'AI-generated challenges', icon: '🤖', category: 'ai', max_players: 8, min_players: 2, is_playable: true },
  { id: 'random-challenge', name: 'Random Challenge', description: 'Unexpected challenges', icon: '🎲', category: 'ai', max_players: 6, min_players: 2, is_playable: true },
  { id: 'team-challenge', name: 'Team Challenge', description: 'Team-based missions', icon: '👥', category: 'ai', max_players: 8, min_players: 4, is_playable: true },
  { id: '1v1-challenge', name: '1v1 Challenge', description: 'Head to head', icon: '⚔️', category: 'ai', max_players: 2, min_players: 2, is_playable: true },
  { id: 'custom-ai', name: 'Custom AI Game', description: 'Create your own', icon: '✨', category: 'ai', max_players: 10, min_players: 2, is_playable: true },
];

type Step = 1 | 2 | 3 | 4;

export const CreateGroupScreen: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const [category, setCategory] = useState<'popular' | 'ai'>('popular');
  const [selectedGame, setSelectedGame] = useState<string>('mafia');
  const [privacy, setPrivacy] = useState<PrivacyType>('public');
  const [playerLimit, setPlayerLimit] = useState(8);

  const games = category === 'popular' ? popularGames : aiGames;

  const nextStep = () => setStep((prev) => Math.min(prev + 1, 4) as Step);
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1) as Step);

  const handleCreate = () => {
    navigate('/lobby');
  };

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <button onClick={step === 1 ? () => navigate('/home') : prevStep} className="p-2 -ml-2 rounded-xl hover:bg-background-tertiary transition-colors">
          <ChevronLeft size={20} />
        </button>
        <h1 className="font-bold">Create Group</h1>
        <div className="w-8" />
      </header>

      <div className="px-5 pt-5">
        {/* Step Indicator */}
        <div className="flex gap-2 mb-6">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={cn(
                'flex-1 h-1 rounded-full transition-all duration-300',
                s < step ? 'bg-gradient-to-r from-accent-violet to-accent-cyan' :
                s === step ? 'bg-accent-violet' :
                'bg-background-tertiary'
              )}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Choose your game</h2>
              <p className="text-content-muted mb-6">Select a game category to get started</p>

              <div className="flex flex-col gap-4">
                <div
                  onClick={() => { setCategory('popular'); nextStep(); }}
                  className="card-game cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="game-icon game-icon-popular">🎮</div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg">Popular Games</h3>
                      <p className="text-content-muted text-sm">Classic multiplayer games</p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => { setCategory('ai'); nextStep(); }}
                  className="card-game card-ai cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="game-icon game-icon-ai">🤖</div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg">AI Games</h3>
                      <p className="text-content-muted text-sm">AI-generated challenges</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Select a game</h2>
              <p className="text-content-muted mb-6">Pick your game mode</p>

              <div className="flex flex-col gap-3">
                {games.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    isSelected={selectedGame === game.id}
                    onClick={() => game.is_playable && setSelectedGame(game.id)}
                  />
                ))}
              </div>

              <PrimaryButton fullWidth className="mt-6" onClick={nextStep}>
                Continue
              </PrimaryButton>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Privacy</h2>
              <p className="text-content-muted mb-6">Who can join your game?</p>

              <div className="flex flex-col gap-3">
                <div
                  onClick={() => setPrivacy('public')}
                  className={cn(
                    'card flex items-center gap-4 cursor-pointer transition-all',
                    privacy === 'public' && 'border-accent-violet bg-accent-violet/5'
                  )}
                >
                  <div className="game-icon game-icon-popular w-12 h-12 text-xl">🌎</div>
                  <div className="flex-1">
                    <div className="font-semibold">Public</div>
                    <div className="text-xs text-content-muted">Anyone can discover and join</div>
                  </div>
                  {privacy === 'public' && (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--violet)" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>

                <div
                  onClick={() => setPrivacy('private')}
                  className={cn(
                    'card flex items-center gap-4 cursor-pointer transition-all',
                    privacy === 'private' && 'border-accent-violet bg-accent-violet/5'
                  )}
                >
                  <div className="game-icon game-icon-ai w-12 h-12 text-xl">🔒</div>
                  <div className="flex-1">
                    <div className="font-semibold">Private</div>
                    <div className="text-xs text-content-muted">Only people with invite code</div>
                  </div>
                  {privacy === 'private' && (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--violet)" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
              </div>

              <PrimaryButton fullWidth className="mt-6" onClick={nextStep}>
                Continue
              </PrimaryButton>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <h2 className="text-2xl font-bold mb-2">Player Limit</h2>
              <p className="text-content-muted mb-8">How many players can join?</p>

              <div className="text-center mb-8">
                <div className="text-6xl font-extrabold bg-gradient-to-br from-accent-violet-glow to-accent-cyan-glow bg-clip-text text-transparent">
                  {playerLimit}
                </div>
                <div className="text-content-muted text-sm mt-1">players</div>
              </div>

              <div className="relative h-1.5 bg-background-tertiary rounded-full mb-2">
                <div
                  className="absolute h-full bg-gradient-to-r from-accent-violet to-accent-cyan rounded-full transition-all"
                  style={{ width: `${((playerLimit - 5) / 7) * 100}%` }}
                />
                <input
                  type="range"
                  min={5}
                  max={12}
                  value={playerLimit}
                  onChange={(e) => setPlayerLimit(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full shadow-glow cursor-pointer transition-all"
                  style={{ left: `${((playerLimit - 5) / 7) * 100}%`, transform: 'translate(-50%, -50%)' }}
                />
              </div>
              <div className="flex justify-between text-xs text-content-muted">
                <span>5</span>
                <span>12</span>
              </div>

              <PrimaryButton fullWidth size="lg" className="mt-10" onClick={handleCreate}>
                Create Group
              </PrimaryButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
