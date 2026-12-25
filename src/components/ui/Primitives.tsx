import React from 'react';
import { motion } from 'framer-motion';

export function XPBar({
  percent,
  height = 8,
  className = '',
}: {
  percent: number;
  height?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-white/[0.06] ${className}`}
      style={{ height }}
    >
      <motion.div
        className="h-full rounded-full"
        style={{
          background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent-hover) 100%)',
          boxShadow: 'var(--accent-glow)',
        }}
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.18 }}
        className={`w-full ${maxWidth} max-h-[88vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12161C] shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-white/[0.06] bg-[#12161C]/95 px-6 py-4 backdrop-blur">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-100"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
      </motion.div>
    </div>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  const styles: Record<string, string> = {
    Learning: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
    Projects: 'bg-violet-500/12 text-violet-300 border-violet-500/25',
    College: 'bg-indigo-500/12 text-indigo-300 border-indigo-500/25',
    Career: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
    Health: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
    Recovery: 'bg-teal-500/12 text-teal-300 border-teal-500/25',
    Nutrition: 'bg-orange-500/12 text-orange-300 border-orange-500/25',
    Personal: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
  };
  const cls = styles[category] ?? styles.Personal;
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {category}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cls =
    priority === 'Must do'
      ? 'bg-rose-500/12 text-rose-300 border-rose-500/25'
      : priority === 'Should do'
      ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
      : 'bg-white/5 text-slate-400 border-white/10';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {priority}
    </span>
  );
}

export function PlayerAvatar({
  src,
  alt = 'LIFEO Profile',
  glyph = 'L',
  bg = 'from-lime-400/20 to-emerald-600/10',
  size = 'md',
  className = '',
}: {
  src?: string;
  alt?: string;
  glyph?: string;
  bg?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const sizeCls =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
      ? 'h-12 w-12 text-base'
      : size === 'xl'
      ? 'h-20 w-20 text-3xl'
      : 'h-9 w-9 text-sm';

  if (src) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#0C0F14] ${sizeCls} ${className}`}
      >
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover object-center"
          loading="eager"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br ${bg} ${sizeCls} ${className}`}
    >
      {glyph}
    </div>
  );
}

export function NewBadge({ className = '' }: { className?: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      className={`inline-flex items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-muted)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--accent)] ${className}`}
    >
      NEW
    </motion.span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[var(--accent)]">
        {icon}
      </div>
      <h4 className="font-display text-base font-semibold text-slate-100">{title}</h4>
      <p className="mt-1 max-w-sm text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
