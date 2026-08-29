import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PrimaryButton } from '@components/ui/PrimaryButton';

export const AuthScreen: React.FC = () => {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/home');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-10 bg-background-primary">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <div className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-accent-violet to-accent-electric flex items-center justify-center text-3xl mx-auto mb-5 shadow-glow">
          🎯
        </div>
        <h1 className="text-[1.75rem] font-bold mb-1.5">
          {isSignUp ? 'Create Account' : 'Welcome back'}
        </h1>
        <p className="text-content-muted text-sm">
          {isSignUp ? 'Start your gaming journey' : 'Sign in to continue your mission'}
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 mb-6">
        {isSignUp && (
          <input
            type="text"
            placeholder="Username"
            className="input"
            required
          />
        )}
        <input
          type="email"
          placeholder="Email address"
          className="input"
          defaultValue="player@example.com"
          required
        />
        <input
          type="password"
          placeholder="Password"
          className="input"
          defaultValue="••••••••"
          required
        />
        
        {!isSignUp && (
          <div className="flex justify-end">
            <button type="button" className="text-content-secondary text-sm hover:text-content-primary transition-colors">
              Forgot password?
            </button>
          </div>
        )}

        <PrimaryButton type="submit" fullWidth size="lg">
          {isSignUp ? 'Sign Up' : 'Sign In'}
        </PrimaryButton>
      </form>

      <div className="flex items-center gap-4 my-4">
        <div className="flex-1 h-px bg-white/[0.06]" />
        <span className="text-content-muted text-xs">or</span>
        <div className="flex-1 h-px bg-white/[0.06]" />
      </div>

      <PrimaryButton variant="secondary" fullWidth className="gap-2.5">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Continue with Google
      </PrimaryButton>

      <p className="text-center mt-8 text-content-muted text-sm">
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          onClick={() => setIsSignUp(!isSignUp)}
          className="text-accent-violet-glow font-semibold hover:underline"
        >
          {isSignUp ? 'Sign In' : 'Sign Up'}
        </button>
      </p>
    </div>
  );
};
