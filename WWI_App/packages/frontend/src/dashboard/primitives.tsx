import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { rise } from './motion';

export function Card({
  title,
  eyebrow,
  action,
  className,
  children,
}: {
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      variants={rise}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className={cn('glass rounded-4xl p-600 flex flex-col gap-400 min-w-0', className)}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-300">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-200 leading-200 font-semibold uppercase tracking-widest text-muted-foreground">
                {eyebrow}
              </p>
            )}
            {title && <h2 className="font-heading text-500 leading-500 font-semibold">{title}</h2>}
          </div>
          {action}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** Animated number that counts up from 0 on mount (instant when reduced motion is on). */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setShown,
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <span className="tabular-nums">{format(reduce ? value : shown)}</span>;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-muted p-100 gap-100">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative rounded-full px-300 py-100 text-200 leading-200 font-semibold transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${label}`}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-3xl bg-muted', className)} />;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="flex flex-1 items-center justify-center py-600 text-300 text-muted-foreground">{children}</p>
  );
}

/** Horizontal bar whose width animates in. */
export function Bar({ ratio, color, delay = 0 }: { ratio: number; color: string; delay?: number }) {
  return (
    <div className="h-200 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }}
        transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
