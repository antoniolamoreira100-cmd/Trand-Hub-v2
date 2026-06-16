import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
};

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

export function Modal({ open, onClose, title, description, children, size = 'md', className }: ModalProps) {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/20 p-4 sm:p-6">
      <div className="min-h-full flex items-start sm:items-center justify-center">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        {/* Modal */}
        <div className={cn(
          'relative z-10 w-full rounded-2xl border border-white/10 bg-white dark:bg-slate-900 shadow-2xl shadow-black/50',
          'animate-in fade-in zoom-in-95 duration-200',
          'max-w-full',
          'max-h-[calc(100vh-4rem)] overflow-hidden',
          sizes[size],
          className
        )}>
          {/* Header */}
          {(title || description) && (
            <div className="border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              {title && <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>}
              {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
          )}
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
          {/* Content */}
          <div className="max-h-[calc(100vh-9rem)] overflow-y-auto p-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
