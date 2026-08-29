import React from 'react';
import { Avatar } from './Avatar';
import { VoiceWave } from '@components/voice/VoiceWave';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@lib/utils';
import type { Player } from '@/types';

interface PlayerCardProps {
  player: Player;
  showRole?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  className?: string;
}

export const PlayerCard = React.memo<PlayerCardProps>(({
  player,
  showRole,
  isSelected,
  onClick,
  className,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer',
        'bg-background-secondary border-white/[0.06]',
        isSelected && 'border-accent-violet bg-accent-violet/5 shadow-[0_0_20px_rgba(139,92,246,0.15)]',
        !isSelected && 'hover:border-white/10 hover:-translate-y-0.5',
        className
      )}
    >
      <Avatar
        name={player.username}
        size="md"
        isOnline={player.status === 'online' || player.status === 'ready'}
        isSpeaking={player.is_speaking}
        isHost={player.is_host}
      />
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-sm truncate">{player.username}</span>
          {player.is_host && <span className="text-xs">👑</span>}
        </div>
        <div className={cn(
          'text-xs mt-0.5',
          player.status === 'ready' ? 'text-semantic-success' :
          player.status === 'not_ready' ? 'text-semantic-warning' :
          'text-content-muted'
        )}>
          {player.status === 'ready' ? '● Ready' :
           player.status === 'not_ready' ? '○ Not Ready' :
           player.is_alive === false ? '💀 Eliminated' :
           '● Online'}
        </div>
        {showRole && player.role && (
          <div className="text-xs text-accent-violet-glow mt-0.5 capitalize">
            {player.role}
          </div>
        )}
      </div>
      
      {player.is_speaking && <VoiceWave />}
      
      <button
        onClick={(e) => { e.stopPropagation(); }}
        className={cn(
          'p-1.5 rounded-lg transition-colors',
          player.is_muted ? 'text-semantic-danger' : 'text-content-muted hover:text-content-primary'
        )}
      >
        {player.is_muted ? <MicOff size={16} /> : <Mic size={16} />}
      </button>
    </div>
  );
});

PlayerCard.displayName = 'PlayerCard';
