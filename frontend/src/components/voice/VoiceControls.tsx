import React from 'react';
import { Mic, MicOff, Headphones, VolumeX } from 'lucide-react';
import { cn } from '@lib/utils';
import { VoiceWave } from '@components/voice/VoiceWave';

interface VoiceControlsProps {
  isMuted: boolean;
  isDeafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  isSpeaking?: boolean;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  isMuted,
  isDeafened,
  onToggleMute,
  onToggleDeafen,
  isSpeaking,
}) => {
  return (
    <div className="glass flex items-center justify-between gap-4 rounded-2xl px-4 py-3">
      <div className="flex items-center gap-2 text-content-secondary text-sm">
        {isSpeaking && !isMuted ? (
          <VoiceWave />
        ) : (
          <span className="text-xs text-content-muted">
            {isMuted ? 'Микрофон унтарсан' : 'Дуугүй байна'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onToggleMute}
          aria-pressed={isMuted}
          className={cn(
            'w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200',
            isMuted
              ? 'bg-semantic-danger/15 text-semantic-danger'
              : 'bg-background-elevated text-content-primary hover:bg-white/10'
          )}
        >
          {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <button
          onClick={onToggleDeafen}
          aria-pressed={isDeafened}
          className={cn(
            'w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200',
            isDeafened
              ? 'bg-semantic-danger/15 text-semantic-danger'
              : 'bg-background-elevated text-content-primary hover:bg-white/10'
          )}
        >
          {isDeafened ? <VolumeX size={18} /> : <Headphones size={18} />}
        </button>
      </div>
    </div>
  );
};
