import React from 'react';
import { Home, Gamepad2, Plus, Users, User } from 'lucide-react';
import { cn } from '@lib/utils';
import { useNavigate, useLocation } from 'react-router-dom';

const navItems = [
  { icon: Home, label: 'Home', path: '/home' },
  { icon: Gamepad2, label: 'Games', path: '/games' },
  { icon: Plus, label: 'Create', path: '/create', isSpecial: true },
  { icon: Users, label: 'Lobby', path: '/lobby' },
  { icon: User, label: 'Profile', path: '/profile' },
];

export const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background-primary/92 backdrop-blur-xl border-t border-white/[0.06] z-50">
      <div className="max-w-lg mx-auto flex justify-around items-end pb-6 pt-2">
        {navItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={cn(
              'flex flex-col items-center gap-1 px-4 py-1 transition-colors duration-200',
              item.isSpecial && '-mt-5',
              location.pathname === item.path
                ? item.isSpecial ? 'text-white' : 'text-accent-violet'
                : 'text-content-muted hover:text-content-secondary'
            )}
          >
            <div className={cn(
              'flex items-center justify-center transition-all duration-200',
              item.isSpecial
                ? 'w-12 h-12 rounded-2xl bg-gradient-to-br from-accent-violet to-accent-electric shadow-glow'
                : 'w-6 h-6'
            )}>
              <item.icon size={item.isSpecial ? 22 : 20} strokeWidth={location.pathname === item.path ? 2.5 : 2} />
            </div>
            <span className={cn(
              'text-[10px] font-medium',
              item.isSpecial && 'text-accent-violet'
            )}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
9