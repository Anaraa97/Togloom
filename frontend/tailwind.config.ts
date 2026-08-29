import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#0A0A0F',
          secondary: '#12121A',
          tertiary: '#1A1A24',
          elevated: '#22222E',
        },
        accent: {
          violet: '#8B5CF6',
          'violet-glow': '#A78BFA',
          electric: '#6366F1',
          cyan: '#06B6D4',
          'cyan-glow': '#67E8F9',
        },
        semantic: {
          success: '#10B981',
          warning: '#F59E0B',
          danger: '#EF4444',
          info: '#3B82F6',
          ai: '#D946EF',
        },
        content: {
          primary: '#F8FAFC',
          secondary: '#94A3B8',
          muted: '#64748B',
          inverse: '#0A0A0F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'Space Grotesk', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        game: '20px',
        card: '16px',
        button: '12px',
      },
      boxShadow: {
        glow: '0 0 20px rgba(139, 92, 246, 0.3)',
        'glow-cyan': '0 0 20px rgba(6, 182, 212, 0.3)',
        'glow-ai': '0 0 20px rgba(217, 70, 239, 0.3)',
        card: '0 4px 24px rgba(0, 0, 0, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'float': 'float 4s ease-in-out infinite',
        'speak': 'speak 1.5s infinite',
        'shimmer': 'shimmer 2s infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        speak: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(6,182,212,0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(6,182,212,0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(139,92,246,0.2)' },
          '50%': { boxShadow: '0 0 30px rgba(139,92,246,0.4)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
