import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export const SplashScreen: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/auth');
    }, 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-10 text-center bg-background-primary">
      {/* Animated Logo */}
      <div className="relative w-[120px] h-[120px] flex items-center justify-center">
        <motion.div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-accent-violet to-accent-cyan opacity-20"
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute inset-2 rounded-full bg-gradient-to-br from-accent-violet to-accent-electric opacity-40"
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.6, 0.4] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        />
        <motion.div
          className="absolute inset-4 rounded-full bg-gradient-to-br from-accent-violet to-accent-cyan flex items-center justify-center text-4xl shadow-glow"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 12, delay: 0.3 }}
        >
          🎯
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <h1 className="text-[2rem] font-extrabold tracking-tight leading-tight">
          AI Mission<br />
          <span className="bg-gradient-to-br from-accent-violet-glow to-accent-cyan-glow bg-clip-text text-transparent">
            Challenge
          </span>
        </h1>
        <p className="text-content-muted text-[0.95rem] mt-2">
          The future of social gaming
        </p>
      </motion.div>

      <motion.div
        className="mt-10 w-full max-w-[280px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        <div className="h-1 bg-background-tertiary rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-accent-violet to-accent-cyan rounded-full"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 2.5, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </div>
  );
};
