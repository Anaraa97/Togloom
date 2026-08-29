import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, MoreHorizontal, Copy, QrCode } from 'lucide-react';
import { PlayerCard } from '@components/player/PlayerCard';
import { VoiceControls } from '@components/voice/VoiceControls';
import { PrimaryButton } from '@components/ui/PrimaryButton';
import type { Player } from '@/types';

const mockPlayers: Player[] = [
  { id: '1', user_id: 'u1', username: 'Anar', status: 'ready', is_host: true, is_speaking: true, is_muted: false, is_alive: true, joined_at: new Date().toISOString() },
  { id: '2', user_id: 'u2', username: 'Shadow', status: 'ready', is_host: false, is_speaking: true, is_muted: false, is_alive: true, joined_at: new Date().toISOString() },
  { id: '3', user_id: 'u3', username: 'Mystic', status: 'not_ready', is_host: false, is_speaking: false, is_muted: true, is_alive: true, joined_at: new Date().toISOString() },
  { id: '4', user_id: 'u4', username: 'Nova', status: 'ready', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: new Date().toISOString() },
  { id: '5', user_id: 'u5', username: 'Phoenix', status: 'ready', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: new Date().toISOString() },
  { id: '6', user_id: 'u6', username: 'Viper', status: 'ready', is_host: false, is_speaking: false, is_muted: false, is_alive: true, joined_at: new Date().toISOString() },
];

export const LobbyScreen: React.FC = () => {
  const navigate = useNavigate();
  const [players, setPlayers] = useState(mockPlayers);
  const [voiceState, setVoiceState] = useState({ isMuted: false, isDeafened: false });

  const readyCount = players.filter((p) => p.status === 'ready').length;
  const canStart = readyCount >= 5;

  const toggleReady = (playerId: string) => {
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId
          ? { ...p, status: p.status === 'ready' ? 'not_ready' : 'ready' as const }
          : p
      )
    );
  };

  return (
    <div className="min-h-screen pb-32">
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <button onClick={() => navigate('/home')} className="p-2 -ml-2 rounded-xl hover:bg-background-tertiary transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className="font-bold text-sm">Mafia</h1>
          <p className="text-content-muted text-xs">Round 1 • Waiting</p>
        </div>
        <button className="p-2 -mr-2 rounded-xl hover:bg-background-tertiary transition-colors">
          <MoreHorizontal size={20} />
        </button>
      </header>

      <div className="px-5 pt-4">
        {/* Game Info */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <span className="badge badge-private text-[10px]">🔒 Private</span>
            <span className="font-mono font-bold text-accent-violet-glow text-sm tracking-wider">A7K92P</span>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ghost px-3 py-1.5 text-xs gap-1.5">
              <Copy size={12} />
              Copy
            </button>
            <button className="btn btn-ghost px-3 py-1.5 text-xs gap-1.5">
              <QrCode size={12} />
              QR
            </button>
          </div>
        </div>

        {/* Players Header */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold">
            Players <span className="text-content-muted font-normal">({players.length}/8)</span>
          </h3>
          <span className="badge badge-success text-[10px]">{readyCount} Ready</span>
        </div>

        {/* Player List */}
        <div className="flex flex-col gap-2.5 mb-6">
          {players.map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <PlayerCard
                player={player}
                onClick={() => toggleReady(player.id)}
              />
            </motion.div>
          ))}
          
          {/* Empty Slot */}
          <div className="card flex items-center gap-3.5 p-3.5 opacity-50">
            <div className="w-12 h-12 rounded-full bg-background-elevated flex items-center justify-center text-content-muted font-bold">
              ?
            </div>
            <div className="text-content-muted text-sm">Waiting for player...</div>
          </div>
        </div>

        {/* Start Button */}
        <PrimaryButton
          fullWidth
          size="lg"
          disabled={!canStart}
          onClick={() => navigate('/mafia')}
          className={canStart ? 'animate-glow-pulse' : ''}
        >
          {canStart ? 'START GAME' : `Waiting for ${5 - readyCount} more players...`}
        </PrimaryButton>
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
