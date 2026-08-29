import React, { useEffect, useState } from 'react';
import { formatTime } from '@lib/utils';
import { cn } from '@lib/utils';

interface GameTimerProps {
  duration: number;
  onComplete?: () => void;
  warningThreshold?: number;
  className?: string;
}

export const GameTimer: React.FC<GameTimerProps> = ({
  duration,
  onComplete,
  warningThreshold = 30,
  className,
}) => {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (timeLeft <= 0) {
      onComplete?.();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, onComplete]);

  const isWarning = timeLeft <= warningThreshold;
  const progress = ((duration - timeLeft) / duration) * 100;

  return (
    <div className={cn('text-center', className)}>
      <div className={cn(
        'font-mono font-bold text-4xl tabular-nums',
        isWarning ? 'text-semantic-danger' : 'bg-gradient-to-br from-content-primary to-content-secondary bg-clip-text text-transparent'
      )}>
        {formatTime(timeLeft)}
      </div>
      <div className="w-full h-1 bg-background-tertiary rounded-full mt-3 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-1000 ease-linear',
            isWarning ? 'bg-semantic-danger' : 'bg-gradient-to-r from-accent-violet to-accent-cyan'
          )}
          style={{ width: `${100 - progress}%` }}
        />
      </div>
    </div>
  );
};
