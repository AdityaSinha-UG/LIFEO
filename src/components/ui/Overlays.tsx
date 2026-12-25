import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, CheckCircle2, Info, AlertTriangle, X, Trophy } from 'lucide-react';
import { useLifeOS } from '../../state/LifeOSContext';

export function ToastAndLevelUpOverlays() {
  const { toasts, dismissToast, levelUpEvent, dismissLevelUp, levelProgress } = useLifeOS();

  return (
    <>
      {/* Toasts */}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col gap-2 md:bottom-5 md:right-5">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.tone === 'xp'
                ? Sparkles
                : t.tone === 'success'
                ? CheckCircle2
                : t.tone === 'warning' || t.tone === 'error'
                ? AlertTriangle
                : Info;
            const ringClass =
              t.tone === 'xp'
                ? 'border-[var(--accent-border)] bg-[#11160F]'
                : t.tone === 'error'
                ? 'border-rose-500/35 bg-[#191114]'
                : 'border-white/12 bg-[#141820]';

            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: 24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.95 }}
                className={`pointer-events-auto flex min-w-[230px] max-w-[320px] items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur ${ringClass}`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    t.tone === 'xp'
                      ? 'text-[var(--accent)]'
                      : t.tone === 'success'
                      ? 'text-emerald-400'
                      : t.tone === 'error'
                      ? 'text-rose-400'
                      : 'text-sky-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-100">{t.title}</div>
                  {t.detail && <div className="mt-0.5 truncate text-[11px] text-slate-400">{t.detail}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="text-slate-500 hover:text-slate-200"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Level Up Celebration Modal */}
      <AnimatePresence>
        {levelUpEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={dismissLevelUp}
          >
            <motion.div
              initial={{ scale: 0.85, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 12, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--accent-border)] bg-[#101410] p-8 text-center shadow-2xl"
              style={{ boxShadow: '0 0 60px rgba(163, 230, 53, 0.22)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ rotate: -15, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', delay: 0.08 }}
                className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl accent-soft"
              >
                <Trophy className="h-8 w-8" />
              </motion.div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                Level Up Achieved
              </div>
              <h2 className="mt-2 font-display text-4xl font-bold text-white">
                Level {levelUpEvent.toLevel}
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Steady execution paid off. Total earned:{' '}
                <span className="font-mono-num font-semibold text-slate-200">
                  {levelProgress.totalXp} XP
                </span>
              </p>
              <button
                type="button"
                onClick={dismissLevelUp}
                className="accent-btn mt-6 w-full rounded-xl px-4 py-2.5 text-sm"
              >
                Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
