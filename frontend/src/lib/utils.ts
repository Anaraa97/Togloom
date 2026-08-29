import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateGameCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getRoleColor(role?: string): string {
  switch (role) {
    case 'mafia':
      return 'from-red-500 to-orange-500';
    case 'detective':
      return 'from-blue-500 to-indigo-500';
    case 'doctor':
      return 'from-emerald-500 to-teal-500';
    case 'citizen':
      return 'from-slate-500 to-gray-500';
    default:
      return 'from-violet-500 to-electric';
  }
}

export function getRoleBorderColor(role?: string): string {
  switch (role) {
    case 'mafia':
      return 'border-red-500/30';
    case 'detective':
      return 'border-blue-500/30';
    case 'doctor':
      return 'border-emerald-500/30';
    default:
      return 'border-white/10';
  }
}
