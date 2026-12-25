import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Check, ArrowRight, Play } from 'lucide-react';
import { PlayerAvatar } from './ui/Primitives';
import { useLifeOS } from '../state/LifeOSContext';
import { localCommandProvider } from '../engine/commandParser';
import { ProposedAction } from '../types';

interface ChatBubble {
  id: string;
  role: 'system' | 'user';
  text: string;
}

export function OnboardingView() {
  const {
    profile,
    quests,
    routines,
    tasks,
    selectedDate,
    updateProfile,
    completeOnboarding,
    applyProposedActions,
    loadDemoMode,
  } = useLifeOS();

  const [username, setUsername] = useState(profile.username === 'Player One' ? '' : profile.username);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: 'init-1',
      role: 'system',
      text: 'What does your ideal life and daily routine look like?',
    },
    {
      id: 'init-2',
      role: 'system',
      text: 'Mention your college/work schedule, learning goals, projects, internships, languages, health or recovery habits, and preferred focus times.',
    },
  ]);
  const [input, setInput] = useState('');
  const [pendingActions, setPendingActions] = useState<ProposedAction[]>([]);
  const [appliedCount, setAppliedCount] = useState(0);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    setInput('');

    const result = await localCommandProvider.parse(
      text,
      { profile, quests, routines, tasks, selectedDate },
      'onboarding'
    );

    setMessages((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}`,
        role: 'system',
        text:
          result.clarifyingQuestions.length > 0
            ? `${result.conciseResponse} ${result.clarifyingQuestions[0]}`
            : result.conciseResponse,
      },
    ]);

    if (result.actions.length > 0) {
      setPendingActions((prev) => {
        const existingLabels = new Set(prev.map((a) => a.label.toLowerCase()));
        return [...prev, ...result.actions.filter((a) => !existingLabels.has(a.label.toLowerCase()))];
      });
    }
  };

  const toggleAction = (id: string) => {
    setPendingActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a))
    );
  };

  const handleApplySelected = async () => {
    const selected = pendingActions.filter((a) => a.selected);
    if (selected.length === 0) return;
    await applyProposedActions(pendingActions);
    setAppliedCount((c) => c + selected.length);
    setPendingActions([]);
    setMessages((prev) => [
      ...prev,
      {
        id: `sys-applied-${Date.now()}`,
        role: 'system',
        text: `Applied ${selected.length} change${selected.length === 1 ? '' : 's'}. Add more or launch LIFEO.`,
      },
    ]);
  };

  const handleFinish = async () => {
    if (username.trim()) {
      await updateProfile({ username: username.trim() });
    }
    await completeOnboarding();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090B0E] px-4 py-10">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <PlayerAvatar
              src="./pfp.jpg"
              alt="LIFEO"
              size="lg"
              className="border-[var(--accent-border)]"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                LIFEO
              </h1>
              <p className="text-xs text-slate-400">
                Conversational setup • Local-first on this device
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDemoMode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
            >
              <Play className="h-3.5 w-3.5" />
              Try Demo Mode
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 transition hover:bg-white/5"
            >
              Skip for now
            </button>
          </div>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="surface-card overflow-hidden rounded-3xl"
        >
          {/* Optional Name Row */}
          <div className="flex flex-col gap-2 border-b border-white/[0.06] bg-white/[0.02] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-medium text-slate-400">
              Player handle (stored locally)
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your name or handle"
              className="w-full rounded-lg border border-white/10 bg-[#0B0E12] px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none sm:w-56"
            />
          </div>

          {/* Chat Thread */}
          <div className="max-h-[300px] space-y-3 overflow-y-auto px-6 py-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'accent-soft text-slate-100'
                      : 'border border-white/[0.07] bg-white/[0.03] text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Proposed Structured Items */}
          {pendingActions.length > 0 && (
            <div className="border-t border-white/[0.06] bg-[#0D1116] px-6 py-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Review proposed setup ({pendingActions.length})
                </span>
                <button
                  type="button"
                  onClick={handleApplySelected}
                  className="accent-btn inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  Commit Selected
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pendingActions.map((act) => (
                  <label
                    key={act.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                      act.selected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-muted)]'
                        : 'border-white/[0.06] bg-white/[0.02] opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={act.selected}
                      onChange={() => toggleAction(act.id)}
                      className="mt-0.5 accent-[#A3E635]"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100">{act.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{act.detail}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 border-t border-white/[0.06] px-6 py-4"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="e.g., College 9:30 AM to 5:30 PM. Goals: Clear JLPT N5, improve DSA, build projects, apply for internships. Daily hydration & evening walk."
              className="flex-1 resize-none rounded-xl border border-white/10 bg-[#0B0E12] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="accent-btn flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {/* Footer Launch */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-white/[0.015] px-6 py-3.5">
            <span className="text-[11px] text-slate-500">
              {appliedCount > 0
                ? `${appliedCount} structured items committed to IndexedDB.`
                : 'No commitments are invented automatically. You confirm everything.'}
            </span>
            <button
              type="button"
              onClick={handleFinish}
              className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs"
            >
              Enter LIFEO
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
