import React from 'react';

export const VoiceWave = React.memo(() => {
  return (
    <div className="flex items-center gap-[3px] h-5">
      {[0, 0.1, 0.2, 0.15, 0.05].map((delay, i) => (
        <span
          key={i}
          className="w-[3px] bg-accent-cyan rounded-full animate-wave"
          style={{
            height: [8, 14, 10, 16, 8][i],
            animationDelay: `${delay}s`,
          }}
        />
      ))}
    </div>
  );
});

VoiceWave.displayName = 'VoiceWave';
