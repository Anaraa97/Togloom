import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GameTimer } from '@components/game/GameTimer';
import { AIMasterPanel } from '@components/ai/AIMasterPanel';
import { PlayerCard } from '@components/player/PlayerCard';
import { VoiceControls } from '@components/voice/VoiceControls';
import { PrimaryButton } from '@components/ui/PrimaryButton';
import { cn, getRoleBorderColor } from '@lib/utils';
import type { Player, AIMessage, MafiaPhase, PlayerRole } from '@/types';

const mockPlayers: Player[] = [
  { id: '1', user_id: 'u1', username: 'Anar', status: 'online', is_host: true, is_speaking: false, is_muted: false, is_alive: true, role: 'mafia', joined_at: '' },
  { id: '2', user_id: 'u2', username: 'Shadow', status: 'online', is_host: false, is_speaking: true, is_muted: false, is_alive: true, role: 'citizen', joined_at: '' },
  { id: '3', user_id: 'u3', username: 'Mystic', status: 'online', is_host: false, is_speaking: false, is_muted: true, is_alive: true, role: 'detective', joined_at: '' },
  { id: '4', user_id: 'u4', username: 'Nova', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: false, role: 'citizen', joined_at: '' },
  { id: '5', user_id: 'u5', username: 'Phoenix', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, role: 'doctor', joined_at: '' },
  { id: '6', user_id: 'u6', username: 'Viper', status: 'online', is_host: false, is_speaking: false, is_muted: false, is_alive: true, role: 'citizen', joined_at: '' },
];

const aiMessages: AIMessage[] = [
  { id: '1', type: 'narrative', content: 'Night has fallen. Mafia, open your eyes and choose a target. The city sleeps...', timestamp: new Date().toISOString() },
];

export const MafiaGameScreen: React.FC = () => {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<MafiaPhase>('night');
  const [round] = useState(2);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState({ isMuted: false, isDeafened: false });
  const [showRole, setShowRole] = useState(true);

  // Mock current player role
  const [myRole] = useState<PlayerRole>('mafia');

  const alivePlayers = mockPlayers.filter((p) => p.is_alive);

  useEffect(() => {
    const timer = setTimeout(() => setShowRole(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleTimerComplete = () => {
    if (phase === 'night') {
      setPhase('day');
    } else if (phase === 'day') {
      setPhase('voting');
    }
  };

  const getPhaseTitle = () => {
    switch (phase) {
      case 'night': return 'Night Phase';
      case 'day': return 'Day Phase';
      case 'voting': return 'Voting';
      default: return '';
    }
  };

  const getRoleAction = () => {
    switch (myRole) {
      case 'mafia': return 'Choose a target to eliminate';
      case 'detective': return 'Investigate a player';
      case 'doctor': return 'Protect a player';
      default: return 'Wait for the next phase';
    }
  };

  return (
    <div className="min-h-screen pb-32">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">🕵️</span>
          <div>
            <h1 className="font-bold text-sm">Mafia</h1>
            <p className="text-content-muted text-xs">Round {round} • {getPhaseTitle()}</p>
          </div>
        </div>
        <GameTimer duration={84} onComplete={handleTimerComplete} className="scale-75 origin-right" />
      </header>

      <div className="px-5 pt-4">
        {/* AI Master Panel */}
        <AIMasterPanel messages={aiMessages} className="mb-5" />

        {/* Role Reveal (if applicable) */}
        <AnimatePresence>
          {showRole && myRole && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                'relative overflow-hidden rounded-[20px] p-8 text-center mb-5 border-2',
                'bg-gradient-to-br from-background-secondary to-background-tertiary',
                getRoleBorderColor(myRole)
              )}
            >
              <div className="text-5xl mb-4">
                {myRole === 'mafia' ? '🎭' : myRole === 'detective' ? '🔍' : myRole === 'doctor' ? '💉' : '👤'}
              </div>
              <h2 className={cn(
                'text-2xl font-bold mb-2 capitalize',
                myRole === 'mafia' ? 'text-semantic-danger' :
                myRole === 'detective' ? 'text-semantic-info' :
                myRole === 'doctor' ? 'text-semantic-success' :
                'text-content-primary'
              )}>
                You are {myRole}
              </h2>
              <p className="text-content-secondary text-sm">{getRoleAction()}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase Info */}
        <div className="mb-4">
          <h3 className="font-bold text-lg mb-1">{getPhaseTitle()}</h3>
          <p className="text-content-muted text-sm">
            {phase === 'night' ? 'Mafia is choosing a target...' :
             phase === 'day' ? 'Discuss who you think is Mafia.' :
             'Vote for who you think is Mafia.'}
          </p>
        </div>

        {/* Alive Players */}
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-content-muted mb-2">
            Alive Players ({alivePlayers.length})
          </h3>
          <div className="flex flex-col gap-2">
            {alivePlayers.map((player) => (
              <PlayerCard
                key={player.id}
                player={player}
                showRole={false} // Never expose roles in shared state
                isSelected={selectedTarget === player.id}
                onClick={() => {
                  if (myRole !== 'citizen') {
                    setSelectedTarget(player.id);
                  }
                }}
              />
            ))}
          </div>
        </div>

        {/* Action Button */}
        {phase === 'night' && myRole !== 'citizen' && (
          <PrimaryButton
            fullWidth
            size="lg"
            disabled={!selectedTarget}
            onClick={() => setPhase('day')}
          >
            Confirm Action
          </PrimaryButton>
        )}

        {phase === 'day' && (
          <PrimaryButton
            fullWidth
            size="lg"
            onClick={() => navigate('/voting')}
          >
            Start Voting
          </PrimaryButton>
        )}
      </div>

      {/* Voice Controls */}
      <VoiceControls
        isMuted={voiceState.isMuted}
        isDeafened={voiceState.isDeafened}
        onToggleMute={() => setVoiceState((p) => ({ ...p, isMuted: !p.isMuted }))}
        onToggleDeafen={() => setVoiceState((p) => ({ ...p, isDeafened: !p.isDeafened }))}
      />
    </div>
  );
};
