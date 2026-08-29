import React from 'react';
import { cn } from '@lib/utils';
import type { GameType } from '@/types';

interface GameCardProps {
  game: GameType;
  onClick?: () => void;
  isSelected?: boolean;
  className?: string;
}

export const GameCard = React.memo<GameCardProps>(({
  game,
  onClick,
  isSelected,
  className,
}) => {
  const isAI = game.category === 'ai';

  return (
    <div
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-[20px] p-6 cursor-pointer transition-all duration-300',
        'bg-gradient-to-br from-background-secondary to-background-tertiary',
        'border border-white/[0.06]',
        isSelected && (isAI ? 'border-semantic-ai/30 bg-semantic-ai/[0.05]' : 'border-accent-violet/30 bg-accent-violet/[0.05]'),
        !isSelected && 'hover:border-white/10 hover:-translate-y-1 hover:shadow-card',
        className
      )}
    >
      {/* Top accent line */}
      <div className={cn(
        'absolute top-0 left-0 right-0 h-[3px] opacity-0 transition-opacity duration-300',
        isAI ? 'bg-gradient-to-r from-semantic-ai to-purple-600' : 'bg-gradient-to-r from-accent-violet to-accent-cyan',
        (isSelected || !game.coming_soon) && 'group-hover:opacity-100'
      )} />
      
      <div className="flex items-center gap-4">
        <div className={cn(
          'w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0',
          isAI
            ? 'bg-gradient-to-br from-semantic-ai/20 to-purple-600/20'
            : 'bg-gradient-to-br from-accent-violet/20 to-accent-electric/20'
        )}>
          {game.icon}
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-base truncate">{game.name}</h3>
          {game.coming_soon ? (
            <span className="text-xs text-content-muted">Coming Soon</span>
          ) : (
            <span className={cn(
              'text-xs',
              isAI ? 'text-semantic-ai' : 'text-semantic-success'
            )}>
              ● {isAI ? 'Featured' : 'Playable'}
            </span>
          )}
        </div>
      </div>
      
      <p className="mt-3 text-sm text-content-muted line-clamp-2">
        {game.description}
      </p>
    </div>
  );
});

GameCard.displayName = 'GameCard';
