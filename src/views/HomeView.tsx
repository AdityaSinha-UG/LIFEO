import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  Plus,
  SlidersHorizontal,
  ArrowRight,
  Bell,
  Pencil,
  Trash2,
  ArrowRightCircle,
  Sparkles,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Flame,
  Trophy,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { addDays, formatDisplayDate, getGreeting, toLocalDateString } from '../lib/date';
import { AVATAR_OPTIONS } from '../theme/tokens';
import { Task } from '../types';
import {
  CategoryBadge,
  EmptyState,
  NewBadge,
  PlayerAvatar,
  XPBar,
} from '../components/ui/Primitives';

export function HomeView({
  onAddTask,
  onEditTask,
  onOpenScheduleStudio,
}: {
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onOpenScheduleStudio: () => void;
}) {
  const {
    profile,
    tasks,
    quests,
    xpEvents,
    levelProgress,
    accountabilityInsights,
    consistencyStreak,
    weeklyChallenges,
    addTask,
    toggleTaskComplete,
    rescheduleTask,
    deleteTask,
    rescheduleUnfinishedToToday,
    setActiveSection,
    setSelectedDate,
    isItemNew,
  } = useLifeOS();

  const today = toLocalDateString();
  const [quickTitle, setQuickTitle] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCompleted, setShowCompleted] = useState(true);

  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) ?? AVATAR_OPTIONS[0];

  const todayTasks = tasks
    .filter((t) => t.taskDate === today)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const pendingTasks = todayTasks.filter((t) => !t.completed);
  const completedTasks = todayTasks.filter((t) => t.completed);
  const completionPct =
    todayTasks.length > 0 ? Math.round((completedTasks.length / todayTasks.length) * 100) : 0;

  const todayXp = xpEvents
    .filter((e) => e.taskDate === today)
    .reduce((sum, e) => sum + e.amount, 0);

  const mainGoals = quests.filter((q) => q.questType === 'main' && q.status === 'active');
  const sideQuests = quests.filter((q) => q.questType === 'side' && q.status === 'active');

  const getQuestProgress = (questId: string) => {
    const q = quests.find((item) => item.id === questId);
    if (!q || q.milestones.length === 0) return 0;
    return Math.round((q.milestones.filter((m) => m.completed).length / q.milestones.length) * 100);
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    await addTask({
      taskDate: today,
      title,
      category: 'Personal',
      priority: 'Should do',
      estimatedMinutes: 25,
      source: 'manual',
    });
    setQuickTitle('');
  };

  const renderTaskRow = (task: Task) => (
    <motion.div
      key={task.id}
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={`group flex items-start gap-3 rounded-xl border px-4 py-3.5 transition ${
        task.completed
          ? 'border-white/[0.04] bg-white/[0.015] opacity-65'
          : 'border-white/[0.07] bg-[#13171E]/90 hover:border-white/[0.14]'
      }`}
    >
      <button
        type="button"
        onClick={() => toggleTaskComplete(task.id)}
        className="mt-0.5 shrink-0 text-slate-400 transition hover:scale-105 hover:text-[var(--accent)]"
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.completed ? (
          <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" />
        ) : (
          <Circle className="h-5 w-5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div
          className={`flex flex-wrap items-center gap-2 text-sm font-medium ${
            task.completed ? 'text-slate-500 line-through' : 'text-slate-100'
          }`}
        >
          <span>{task.title}</span>
          {isItemNew(task.id) && <NewBadge />}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <CategoryBadge category={task.category} />
          {task.preferredTime && (
            <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400">
              {task.preferredTime}
            </span>
          )}
          <span className="font-mono-num text-[11px] text-slate-500">
            {task.estimatedMinutes}m
          </span>
          {task.postponedCount > 0 && (
            <span className="text-[11px] text-amber-400/80">
              Postponed {task.postponedCount}×
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span className="font-mono-num mr-1 hidden rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-slate-400 sm:inline">
          {task.xpAwarded ? '✓ 1 XP' : '+1 XP'}
        </span>
        {!task.completed && (
          <button
            type="button"
            onClick={() => rescheduleTask(task.id, addDays(today, 1), true)}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-amber-300"
            title="Postpone to tomorrow"
            aria-label="Postpone to tomorrow"
          >
            <ArrowRightCircle className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onEditTask(task)}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-100"
          title="Edit task"
          aria-label="Edit task"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => deleteTask(task.id)}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
          title="Delete task"
          aria-label="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* A. Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className="shrink-0 transition hover:opacity-90"
            title="Open Profile & Settings"
          >
            <PlayerAvatar
              src={avatar.imageSrc}
              alt={profile.username}
              glyph={avatar.glyph}
              bg={avatar.bg}
              size="lg"
              className="border-[var(--accent-border)]"
            />
          </button>
          <div>
            <div className="text-xs text-slate-400">{formatDisplayDate(today)}</div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
              {getGreeting(profile.username)}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Level & XP pill */}
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#111419] px-3.5 py-2 transition hover:border-white/[0.16]"
          >
            <span className="accent-soft font-mono-num rounded-md px-2 py-0.5 text-[11px] font-bold">
              LVL {levelProgress.level}
            </span>
            <span className="font-mono-num text-xs font-medium text-slate-200">
              {levelProgress.totalXp} XP
            </span>
          </button>

          {/* Notifications button */}
          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            className="relative rounded-xl border border-white/[0.08] bg-[#111419] p-2.5 text-slate-300 transition hover:border-white/[0.16] hover:text-white"
            title="Accountability reminders"
            aria-label="Toggle reminders"
          >
            <Bell className="h-4 w-4" />
            {accountabilityInsights.length > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" />
            )}
          </button>
        </div>
      </header>

      {/* Expandable Reminders Drawer (keeps Home clean by default) */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="surface-card space-y-2.5 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Reminders &amp; Check-Ins
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-slate-500 hover:text-slate-200"
                >
                  Close
                </button>
              </div>
              {accountabilityInsights.length === 0 ? (
                <p className="text-xs text-slate-500">
                  You&apos;re all caught up. No pending nudges right now.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {accountabilityInsights.map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
                    >
                      <div className="text-xs font-semibold text-slate-100">{ins.title}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {ins.message}
                      </p>
                      {ins.actionLabel && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (ins.actionType === 'reschedule_unfinished') {
                              await rescheduleUnfinishedToToday();
                            } else if (ins.actionType === 'open_planner') {
                              setSelectedDate(today);
                              setActiveSection('calendar');
                            } else if (ins.actionType === 'open_quest') {
                              setActiveSection('quests');
                            }
                            setShowNotifications(false);
                          }}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                        >
                          {ins.actionLabel}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* B. Daily Progress Strip */}
      <section className="surface-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-2xl font-bold text-white">
              {completedTasks.length}
              <span className="text-slate-500">/{todayTasks.length}</span>
            </span>
            <span className="text-sm text-slate-400">tasks completed today</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 font-mono-num text-xs font-medium text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              {consistencyStreak}d streak
            </span>
            <span className="font-mono-num text-sm font-semibold text-[var(--accent)]">
              +{todayXp} XP today
            </span>
            <span className="font-mono-num text-xs text-slate-400">{completionPct}%</span>
          </div>
        </div>
        <XPBar percent={completionPct} height={8} className="mt-3.5" />
      </section>

      {/* Main Layout: Checklist Centerpiece + Compact Side Column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* C. MAIN DAILY CHECKLIST */}
        <section className="space-y-4 lg:col-span-8">
          <div className="surface-card rounded-2xl p-5 md:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Daily Checklist</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Manage today&apos;s tasks directly here. Each completion awards +1 XP.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(today);
                    setActiveSection('calendar');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-xs text-slate-300 transition hover:border-white/[0.18] hover:text-white"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Calendar
                </button>
                <button
                  type="button"
                  onClick={onAddTask}
                  className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </button>
              </div>
            </div>

            {/* Inline Quick Add */}
            <form onSubmit={handleQuickAdd} className="mb-5 flex gap-2">
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Quick add a task for today..."
                className="flex-1 rounded-xl border border-white/10 bg-[#0B0E12] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-muted)] px-4 py-2.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-on)]"
              >
                Add
              </button>
            </form>

            {todayTasks.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="No tasks for today yet"
                description="Use Quick Add above or click Add Task to build your daily checklist."
              />
            ) : (
              <div className="space-y-5">
                {/* Pending */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span>Pending ({pendingTasks.length})</span>
                  </div>
                  {pendingTasks.length === 0 ? (
                    <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-muted)] px-4 py-3 text-xs font-medium text-[var(--accent)]">
                      All tasks for today are completed. Nice work!
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {pendingTasks.map(renderTaskRow)}
                    </AnimatePresence>
                  )}
                </div>

                {/* Completed */}
                {completedTasks.length > 0 && (
                  <div className="space-y-2 border-t border-white/[0.06] pt-4">
                    <button
                      type="button"
                      onClick={() => setShowCompleted((v) => !v)}
                      className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 transition hover:text-slate-300"
                    >
                      <span>Completed ({completedTasks.length})</span>
                      {showCompleted ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {showCompleted && (
                      <AnimatePresence mode="popLayout">
                        {completedTasks.map(renderTaskRow)}
                      </AnimatePresence>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Side Column: D. Active Quests & E. Command Centre */}
        <aside className="space-y-5 lg:col-span-4">
          {/* D. Active Quests */}
          <div className="surface-card space-y-4 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Active Quests</h2>
              <button
                type="button"
                onClick={() => setActiveSection('quests')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                View all
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {/* Main Goals */}
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Main Goals
              </div>
              {mainGoals.length === 0 ? (
                <p className="text-xs text-slate-500">No active main goals.</p>
              ) : (
                mainGoals.slice(0, 3).map((q) => {
                  const pct = getQuestProgress(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveSection('quests')}
                      className="block w-full rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-left transition hover:border-white/[0.14]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-100">
                          <span className="truncate">{q.title}</span>
                          {isItemNew(q.id) && <NewBadge />}
                        </span>
                        <span className="font-mono-num shrink-0 text-[11px] font-semibold text-[var(--accent)]">
                          {pct}%
                        </span>
                      </div>
                      <XPBar percent={pct} height={4} className="mt-2" />
                    </button>
                  );
                })
              )}
            </div>

            {/* Side Quests */}
            <div className="space-y-2 border-t border-white/[0.06] pt-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Side Quests
              </div>
              {sideQuests.length === 0 ? (
                <p className="text-xs text-slate-500">No active side quests.</p>
              ) : (
                sideQuests.slice(0, 3).map((q) => {
                  const pct = getQuestProgress(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveSection('quests')}
                      className="block w-full rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-left transition hover:border-white/[0.14]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-xs font-medium text-slate-200">
                          <span className="truncate">{q.title}</span>
                          {isItemNew(q.id) && <NewBadge />}
                        </span>
                        <span className="font-mono-num shrink-0 text-[11px] text-slate-400">
                          {pct}%
                        </span>
                      </div>
                      <XPBar percent={pct} height={4} className="mt-2" />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Weekly Challenges */}
          <div className="surface-card space-y-3 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Trophy className="h-4 w-4 text-[var(--accent)]" />
              <span>Weekly Challenges</span>
            </div>
            <div className="space-y-2.5">
              {weeklyChallenges.map((wc) => {
                const pct = Math.min(100, Math.round((wc.current / wc.target) * 100));
                return (
                  <div key={wc.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={wc.completed ? 'font-semibold text-[var(--accent)]' : 'font-medium text-slate-200'}>
                        {wc.title} {wc.completed ? '✓' : ''}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {Math.min(wc.current, wc.target)}/{wc.target}
                      </span>
                    </div>
                    <XPBar percent={pct} height={4} className="mt-2" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* E. Compact Schedule Studio Entry Point */}
          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
              <span>Schedule Studio</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Adjust weekday commitments, wake/sleep windows, and regenerate realistic slots.
            </p>
            <button
              type="button"
              onClick={onOpenScheduleStudio}
              className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-muted)] px-4 py-2.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-on)]"
            >
              Adjust My Schedule
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
