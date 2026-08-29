import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GameTimer } from '@components/game/GameTimer';
import { Avatar } from '@components/player/Avatar';
import { PrimaryButton } from '@components/ui/PrimaryButton';
import { cn } from '@lib/utils';
import type { Player } from '@/types';

const mockPlayers: Player[] = [
  { id: '1', user_id: 'u1', username: 'Anar', status: 'online', is_host: true, is_speaking: false, is_muted: false, is_alive: true, joined_at: '' },
  { id: '2', user_id: 'u2', username: 'Shadow', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: '' },
  { id: '3', user_id: 'u3', username: 'Mystic', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: '' },
  { id: '5', user_id: 'u5', username: 'Phoenix', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: '' },
  { id: '6', user_id: 'u6', username: 'Viper', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: '' },
];

export const VotingScreen: React.FC = () => {
  const navigate = useNavigate();
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [votes, setVotes] = useState<Record<string, number>>({
    '2': 2,
    '3': 1,
  });

  const handleVote = () => {
    if (!selectedPlayer) return;
    setHasVoted(true);
    setVotes((prev) => ({
      ...prev,
      [selectedPlayer]: (prev[selectedPlayer] || 0) + 1,
    }));
    
    // Simulate navigation to results after delay
    setTimeout(() => navigate('/results'), 2000);
  };

  const totalVotes = Object.values(votes).reduce((a, b) => a + b, 0) + (hasVoted ? 0 : 1);

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 text-center">
        <h1 className="font-bold text-lg">Who is Mafia?</h1>
        <p className="text-content-muted text-xs">Select a player and confirm your vote</p>
      </header>

      <div className="px-5 pt-5">
        <GameTimer duration={60} onComplete={() => navigate('/results')} className="mb-6" />

        <div className="text-center mb-2">
          <span className="text-sm text-content-muted">
            {hasVoted ? `Votes submitted: ${totalVotes}/${mockPlayers.length}` : 'Select your suspect'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {mockPlayers.map((player, index) => (
            <motion.button
              key={player.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => !hasVoted && setSelectedPlayer(player.id)}
              disabled={hasVoted}
              className={cn(
                'flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all duration-200',
                'bg-background-secondary',
                selectedPlayer === player.id
                  ? 'border-accent-violet bg-accent-violet/5 shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                  : 'border-white/[0.06] hover:border-white/10',
                hasVoted && 'opacity-70'
              )}
            >
              <Avatar name={player.username} size="lg" />
              <span className="font-semibold text-sm">{player.username}</span>
              {votes[player.id] && (
                <span className="text-xs text-accent-violet font-bold">
                  {votes[player.id]} votes
                </span>
              )}
            </motion.button>
          ))}
        </div>

        {!hasVoted ? (
          <PrimaryButton
            fullWidth
            size="lg"
            disabled={!selectedPlayer}
            onClick={handleVote}
          >
            Confirm Vote
          </PrimaryButton>
        ) : (
          <div className="text-center">
            <div className="inline-flex items-center gap-2 text-semantic-success font-semibold">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Vote submitted
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
