import React from 'react';
import { AIMessageBubble } from './AIMessageBubble';
import { Sparkles } from 'lucide-react';
import type { AIMessage } from '@/types';

interface AIMasterPanelProps {
  messages: AIMessage[];
  className?: string;
}

export const AIMasterPanel: React.FC<AIMasterPanelProps> = ({
  messages,
  className,
}) => {
  const latestMessage = messages[messages.length - 1];

  return (
    <div className={cn(
      'relative overflow-hidden rounded-[20px] p-5',
      'bg-gradient-to-br from-semantic-ai/[0.08] to-purple-900/[0.04]',
      'border border-semantic-ai/20',
      className
    )}>
      {/* Animated background glow */}
      <div className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(217,70,239,0.08)_0%,transparent_70%)] animate-pulse-slow pointer-events-none" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-semantic-ai to-purple-600 flex items-center justify-center shadow-glow-ai">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <div className="font-bold text-sm">AI Game Master</div>
            <div className="text-xs text-semantic-ai flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-semantic-ai animate-pulse" />
              Online
            </div>
          </div>
        </div>
        
        {latestMessage && (
          <div className="bg-background-primary/50 rounded-xl p-4 border border-white/5">
            <AIMessageBubble message={latestMessage} isLatest />
          </div>
        )}
      </div>
    </div>
  );
};

// Need to import cn
import { cn } from '@lib/utils';
