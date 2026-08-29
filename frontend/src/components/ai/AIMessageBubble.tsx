import React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@lib/utils';
import type { AIMessage } from '@/types';

interface AIMessageBubbleProps {
  message: AIMessage;
  isLatest?: boolean;
}

export const AIMessageBubble: React.FC<AIMessageBubbleProps> = ({
  message,
  isLatest,
}) => {
  return (
    <div className={cn(
      'flex gap-3 animate-fadeIn',
      isLatest && 'animate-pulse-slow'
    )}>
      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-semantic-ai to-purple-600 flex items-center justify-center shadow-glow-ai">
        <Sparkles size={18} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-sm text-semantic-ai">AI Game Master</span>
          <span className="text-xs text-content-muted">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <div className="bg-background-tertiary/50 rounded-xl rounded-tl-sm px-4 py-3 border border-semantic-ai/10">
          <p className="text-sm text-content-secondary leading-relaxed">
            "{message.content}"
          </p>
        </div>
      </div>
    </div>
  );
};
