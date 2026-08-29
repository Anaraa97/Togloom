import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Link2, ScanLine } from 'lucide-react';
import { PrimaryButton } from '@components/ui/PrimaryButton';

export const JoinGroupScreen: React.FC = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) value = value[0];
    const newCode = [...code];
    newCode[index] = value.toUpperCase();
    setCode(newCode);

    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const isComplete = code.every((c) => c.length === 1);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 bg-background-primary/85 backdrop-blur-xl border-b border-white/[0.06] px-5 py-4 flex items-center justify-between">
        <button onClick={() => navigate('/home')} className="p-2 -ml-2 rounded-xl hover:bg-background-tertiary transition-colors">
          <ChevronLeft size={20} />
        </button>
        <h1 className="font-bold">Join Game</h1>
        <div className="w-8" />
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 12 }}
          className="w-20 h-20 rounded-3xl bg-gradient-to-br from-accent-violet to-accent-electric flex items-center justify-center text-3xl mb-6 shadow-glow"
        >
          <Link2 size={32} className="text-white" />
        </motion.div>

        <h2 className="text-2xl font-bold mb-2">Enter Game Code</h2>
        <p className="text-content-muted text-sm mb-8">Ask the host for the 6-digit code</p>

        <div className="flex gap-2 mb-8">
          {code.map((char, i) => (
            <input
              key={i}
              ref={(el) => { inputsRef.current[i] = el; }}
              type="text"
              maxLength={1}
              value={char}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-14 h-16 bg-background-tertiary border border-white/[0.06] rounded-xl text-center text-2xl font-bold text-content-primary focus:border-accent-violet focus:shadow-[0_0_0_3px_rgba(139,92,246,0.15)] outline-none transition-all uppercase"
            />
          ))}
        </div>

        <PrimaryButton
          fullWidth
          size="lg"
          disabled={!isComplete}
          onClick={() => navigate('/lobby')}
        >
          Join Game
        </PrimaryButton>

        <div className="flex items-center gap-4 my-6 w-full">
          <div className="flex-1 h-px bg-white/[0.06]" />
          <span className="text-content-muted text-xs">or</span>
          <div className="flex-1 h-px bg-white/[0.06]" />
        </div>

        <PrimaryButton variant="secondary" fullWidth className="gap-2 mb-3">
          <ScanLine size={18} />
          Scan QR Code
        </PrimaryButton>

        <PrimaryButton variant="ghost" fullWidth onClick={() => navigate('/home')}>
          Browse Public Games
        </PrimaryButton>
      </div>
    </div>
  );
};
