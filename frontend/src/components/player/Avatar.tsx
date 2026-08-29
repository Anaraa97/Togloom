import React from 'react';
import { cn } from '@lib/utils';

interface AvatarProps {
  name: string;
  url?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  isSpeaking?: boolean;
  isHost?: boolean;
  gradient?: string;
  className?: string;
}

const sizeMap = {
  sm: 'w-9 h-9 text-sm',
  md: 'w-12 h-12 text-lg',
  lg: 'w-16 h-16 text-2xl',
  xl: 'w-20 h-20 text-3xl',
};

const gradientPresets = [
  'from-amber-500 to-red-500',
  'from-blue-500 to-violet-500',
  'from-emerald-500 to-cyan-500',
  'from-pink-500 to-amber-500',
  'from-violet-500 to-electric',
  'from-cyan-500 to-blue-500',
];

export const Avatar = React.memo<AvatarProps>(({
  name,
  url,
  size = 'md',
  isOnline,
  isSpeaking,
  isHost,
  gradient,
  className,
}) => {
  const initial = name.charAt(0).toUpperCase();
  const bgGradient = gradient || gradientPresets[name.charCodeAt(0) % gradientPresets.length];

  return (
    <div className={cn('relative flex-shrink-0', className)}>
      <div
        className={cn(
          'rounded-full flex items-center justify-center font-bold text-white overflow-hidden',
          'bg-gradient-to-br',
          bgGradient,
          sizeMap[size],
          isSpeaking && 'animate-speak'
        )}
      >
        {url ? (
          <img src={url} alt={name} className="w-full h-full object-cover" />
        ) : (
          initial
        )}
      </div>
      
      {isOnline && (
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-semantic-success rounded-full border-2 border-background-primary" />
      )}
      
      {isHost && (
        <span className="absolute -top-1 -right-1 text-xs" title="Host">👑</span>
      )}
    </div>
  );
});

Avatar.displayName = 'Avatar';
