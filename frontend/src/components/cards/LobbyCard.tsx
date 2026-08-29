import React from 'react';
import { Users, Mic, Globe } from 'lucide-react';
import { cn } from '@lib/utils';
import type { GameGroup } from '@/types';

interface LobbyCardProps {
  lobby: GameGroup & { host_name: string; game_name: string; game_icon: string; player_count: number };
  onJoin?: () => void;
  className?: string;
}

export const LobbyCard = React.memo<LobbyCardProps>(({
  lobby,
  onJoin,
  className,
}) => {
  const isAIGame = lobby.game_name.includes('AI');

  return (
    <div className={cn(
      'bg-background-secondary border border-white/[0.06] rounded-2xl p-5',
      'transition-all duration-250 hover:border-white/10 hover:-translate-y-0.5',
      className
    )}>
      <div className="flex items-center gap-3 mb-3">
        <div className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center text-lg',
          isAIGame
            ? 'bg-gradient-to-br from-semantic-ai/20 to-purple-600/20'
            : 'bg-gradient-to-br from-accent-violet/20 to-accent-electric/20'
        )}>
          {lobby.game_icon}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-sm truncate">{lobby.game_name}</h4>
          <p className="text-xs text-content-muted">Host: {lobby.host_name}</p>
        </div>
        <span className={cn(
          'badge text-[10px]',
          lobby.status === 'waiting' ? 'badge-success' : 'badge-warning'
        )}>
          {lobby.status === 'waiting' ? 'Waiting' : 'In Progress'}
        </span>
      </div>
      
      <div className="flex items-center gap-4 text-xs text-content-muted mb-4">
        <span className="flex items-center gap-1">
          <Users size={12} />
          {lobby.player_count} / {lobby.max_players}
        </span>
        <span className="flex items-center gap-1">
          <Mic size={12} />
          {lobby.voice_enabled ? 'ON' : 'OFF'}
        </span>
        <span className="flex items-center gap-1">
          <Globe size={12} />
          {lobby.language.toUpperCase()}
        </span>
      </div>
      
      <button
        onClick={onJoin}
        className={cn(
          'w-full py-2.5 rounded-xl font-semibold text-sm transition-all',
          isAIGame
            ? 'bg-semantic-ai/15 text-semantic-ai hover:bg-semantic-ai/25'
            : 'bg-accent-violet/15 text-accent-violet hover:bg-accent-violet/25'
        )}
      >
        JOIN
      </button>
    </div>
  );
});

LobbyCard.displayName = 'LobbyCard';
