import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { cn } from '@lib/utils';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
}

const toastStyles: Record<ToastType, string> = {
  success: 'border-semantic-success/20 text-semantic-success',
  error: 'border-semantic-danger/20 text-semantic-danger',
  warning: 'border-semantic-warning/20 text-semantic-warning',
  info: 'border-semantic-info/20 text-semantic-info',
};

const toastIcons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={18} />,
  error: <AlertCircle size={18} />,
  warning: <AlertCircle size={18} />,
  info: <AlertCircle size={18} />,
};

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'success',
  isVisible,
  onClose,
  duration = 3000,
}) => {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -50, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -50, x: '-50%' }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className={cn(
            'fixed top-5 left-1/2 z-[200]',
            'flex items-center gap-3 px-5 py-3.5 rounded-xl',
            'bg-background-elevated border shadow-2xl',
            toastStyles[type]
          )}
        >
          {toastIcons[type]}
          <span className="text-sm font-medium text-content-primary">{message}</span>
          <button
            onClick={onClose}
            className="p-1 -mr-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X size={14} className="text-content-muted" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
