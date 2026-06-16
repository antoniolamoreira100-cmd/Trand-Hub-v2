import React from 'react';
import { cn } from '@/utils/cn';
import { getSignedMediaUrl } from '@/lib/supabase';

type AvatarProps = {
  src?: string | null;
  name?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  onClick?: () => void;
};

const sizes = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
  '2xl': 'h-24 w-24 text-2xl',
};

function getInitials(name?: string | null) {
  if (!name) return '?';
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getGradient(name?: string | null) {
  const gradients = [
    'from-cyan-400 to-blue-500',
    'from-violet-400 to-purple-600',
    'from-blue-400 to-cyan-500',
    'from-purple-400 to-violet-600',
    'from-cyan-500 to-violet-500',
  ];
  if (!name) return gradients[0];
  const idx = name.charCodeAt(0) % gradients.length;
  return gradients[idx];
}

export function Avatar({ src, name, size = 'md', className, onClick }: AvatarProps) {
  const [imgError, setImgError] = React.useState(false);
  const [resolvedSrc, setResolvedSrc] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    setImgError(false);

    if (!src) {
      setResolvedSrc(null);
      return;
    }

    if (src.startsWith('http://') || src.startsWith('https://')) {
      setResolvedSrc(src);
      return;
    }

    getSignedMediaUrl(src)
      .then(url => {
        if (active) setResolvedSrc(url);
      })
      .catch(() => {
        if (active) setResolvedSrc(null);
      });

    return () => {
      active = false;
    };
  }, [src]);

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white/20 dark:ring-slate-700/50',
        sizes[size],
        onClick && 'cursor-pointer hover:ring-cyan-400 transition-all',
        className
      )}
      onClick={onClick}
    >
      {resolvedSrc && !imgError ? (
        <img
          src={resolvedSrc}
          alt={name || 'Avatar'}
          className="h-full w-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className={cn('h-full w-full flex items-center justify-center bg-gradient-to-br font-bold text-white', getGradient(name))}>
          {getInitials(name)}
        </div>
      )}
    </div>
  );
}
