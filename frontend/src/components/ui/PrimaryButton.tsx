import React from 'react';
import { cn } from '@lib/utils';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ai' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const PrimaryButton = React.forwardRef<HTMLButtonElement, PrimaryButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, fullWidth, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center gap-2 font-semibold rounded-button transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';
    
    const variants = {
      primary: 'bg-gradient-to-br from-accent-violet to-accent-electric text-white shadow-glow hover:shadow-lg hover:-translate-y-0.5',
      secondary: 'bg-background-tertiary text-content-primary border border-white/10 hover:bg-background-elevated',
      ai: 'bg-gradient-to-br from-semantic-ai to-purple-600 text-white shadow-glow-ai hover:shadow-lg hover:-translate-y-0.5',
      ghost: 'bg-transparent text-content-secondary border border-white/[0.06] hover:bg-background-tertiary hover:text-content-primary',
      danger: 'bg-semantic-danger/15 text-semantic-danger border border-semantic-danger/20 hover:bg-semantic-danger/25',
    };

    const sizes = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3.5 text-[0.95rem]',
      lg: 'px-8 py-4 text-lg',
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          className
        )}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading ? (
          <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          children
        )}
      </button>
    );
  }
);

PrimaryButton.displayName = 'PrimaryButton';
