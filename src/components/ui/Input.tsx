import React from 'react';
import { cn } from '@/utils/cn';

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
};

export function Input({ label, error, hint, leftIcon, rightElement, className, id, ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={cn(
            'w-full rounded-xl border bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-slate-900 dark:text-slate-100',
            'placeholder-slate-400 dark:placeholder-slate-500',
            'border-slate-200 dark:border-slate-700',
            'focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500',
            'transition-all duration-200',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-red-400 focus:ring-red-400/50 focus:border-red-400',
            leftIcon && 'pl-10',
            rightElement && 'pr-12',
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {rightElement}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  hint?: string;
  charCount?: number;
  maxChars?: number;
};

export function Textarea({ label, error, hint, charCount, maxChars, className, id, ...props }: TextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full rounded-xl border bg-white dark:bg-slate-800/50 px-4 py-3 text-sm text-slate-900 dark:text-slate-100',
          'placeholder-slate-400 dark:placeholder-slate-500',
          'border-slate-200 dark:border-slate-700',
          'focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500',
          'transition-all duration-200 resize-none',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error && 'border-red-400 focus:ring-red-400/50 focus:border-red-400',
          className
        )}
        {...props}
      />
      <div className="flex justify-between">
        <div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        {maxChars !== undefined && charCount !== undefined && (
          <p className={cn(
            'text-xs',
            charCount > maxChars ? 'text-red-500' : charCount > maxChars * 0.8 ? 'text-amber-500' : 'text-slate-400'
          )}>
            {charCount}/{maxChars}
          </p>
        )}
      </div>
    </div>
  );
}
