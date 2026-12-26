import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  Plus,
  Bell,
  Lock,
  Pencil,
  Trash2,
  CalendarDays,
  BookOpen,
  Flame,
  Trophy,
  SlidersHorizontal,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { formatDisplayDate, getGreeting, parseLocalDate, toLocalDateString } from '../lib/date';
import { WEEKDAY_NAMES } from '../engine/scheduleEngine';
import { AVATAR_OPTIONS } from '../theme/tokens';
import {
  ActivityKind,
  HomeworkItem,
  TASK_CATEGORIES,
  TaskCategory,
  TimetableActivity,
} from '../types';
import {
  CategoryBadge,
  EmptyState,
  Modal,
  NewBadge,
  PlayerAvatar,
  XPBar,
} from '../components/ui/Primitives';

export function HomeView({
  onAddHomework,
  onEditHomework,
  onOpenScheduleStudio,
}: {
  onAddHomework: () => void;
  onEditHomework: (item: HomeworkItem) => void;
  onOpenScheduleStudio: () => void;
}) {
  const {
    profile,
    timetableActivities,
    homework,
    subjects,
    xpEvents,
    levelProgress,
    consistencyStreak,
    weeklyChallenges,
    toggleActivityCompleteForDate,
    addTimetableActivity,
    updateTimetableActivity,
    deleteTimetableActivity,
    toggleHomeworkComplete,
    setActiveSection,
    isItemNew,
  } = useLifeOS();

  const today = toLocalDateString();
  const todayWeekday = parseLocalDate(today).getDay();
  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) ?? AVATAR_OPTIONS[0];

  // Activity modal state
  const [actModalOpen, setActModalOpen] = useState(false);
  const [editingAct, setEditingAct] = useState<TimetableActivity | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actKind, setActKind] = useState<ActivityKind>('actionable');
  const [actCategory, setActCategory] = useState<TaskCategory>('Personal');
  const [actStart, setActStart] = useState('18:00');
  const [actEnd, setActEnd] = useState('18:45');
  const [actDays, setActDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [actXp, setActXp] = useState(1);
  const [actReminder, setActReminder] = useState(true);
  const [actNotes, setActNotes] = useState('');

  const todayActivities = useMemo(
    () =>
      timetableActivities
        .filter((a) => a.active && a.daysOfWeek.includes(todayWeekday))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetableActivities, todayWeekday]
  );

  const fixedCommitments = todayActivities.filter((a) => a.kind === 'fixed');
  const actionableActivities = todayActivities.filter((a) => a.kind === 'actionable');

  const completedActCount = actionableActivities.filter((a) =>
    a.completedDates.includes(today)
  ).length;

  const todayHomework = useMemo(
    () =>
      homework.filter(
        (h) => h.plannedWorkDate === today || (!h.completed && h.dueDate <= today)
      ),
    [homework, today]
  );

  const totalActionable = actionableActivities.length + todayHomework.length;
  const totalCompleted =
    completedActCount + todayHomework.filter((h) => h.completed).length;
  const completionPct =
    totalActionable > 0 ? Math.round((totalCompleted / totalActionable) * 100) : 0;

  const todayXp = xpEvents
    .filter((e) => e.taskDate === today)
    .reduce((sum, e) => sum + e.amount, 0);

  const getSubjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? 'General';

  const openCreateActivity = () => {
    setEditingAct(null);
    setActTitle('');
    setActKind('actionable');
    setActCategory('Learning');
    setActStart('18:00');
    setActEnd('18:45');
    setActDays([0, 1, 2, 3, 4, 5, 6]);
    setActXp(1);
    setActReminder(true);
    setActNotes('');
    setActModalOpen(true);
  };

  const openEditActivity = (act: TimetableActivity) => {
    setEditingAct(act);
    setActTitle(act.title);
    setActKind(act.kind);
    setActCategory(act.category);
    setActStart(act.startTime);
    setActEnd(act.endTime);
    setActDays(act.daysOfWeek);
    setActXp(act.xpReward);
    setActReminder(act.reminderEnabled);
    setActNotes(act.notes);
    setActModalOpen(true);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    if (editingAct) {
      await updateTimetableActivity(editingAct.id, {
        title: actTitle.trim(),
        kind: actKind,
        category: actCategory,
        startTime: actStart,
        endTime: actEnd,
        daysOfWeek: actDays.length > 0 ? actDays : [todayWeekday],
        xpReward: actKind === 'fixed' ? 0 : Math.max(0, actXp),
        reminderEnabled: actReminder,
        notes: actNotes.trim(),
      });
    } else {
      await addTimetableActivity({
        title: actTitle.trim(),
        kind: actKind,
        category: actCategory,
        startTime: actStart,
        endTime: actEnd,
        daysOfWeek: actDays.length > 0 ? actDays : [todayWeekday],
        xpReward: actKind === 'fixed' ? 0 : Math.max(0, actXp),
        reminderEnabled: actReminder,
        notes: actNotes.trim(),
        subjectId: null,
        active: true,
      });
    }
    setActModalOpen(false);
  };

  const toggleDay = (day: number) => {
    setActDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className="shrink-0 transition hover:opacity-90"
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddHomework}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Add Homework
          </button>
          <button
            type="button"
            onClick={openCreateActivity}
            className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Activity
          </button>
        </div>
      </header>

      {/* Daily Progress Bar */}
      <section className="surface-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="accent-soft font-mono-num rounded-lg px-2.5 py-1 text-xs font-bold">
              LVL {levelProgress.level}
            </span>
            <span className="font-mono-num text-xl font-bold text-white">
              {totalCompleted}
              <span className="text-slate-500">/{totalActionable}</span>
            </span>
            <span className="text-xs text-slate-400">completed today</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 font-mono-num text-xs text-amber-300">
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

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Time-Based Daily Checklist */}
        <section className="space-y-5 lg:col-span-8">
          {/* Actionable Daily Timeline */}
          <div className="surface-card rounded-2xl p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-white">Today&apos;s Timetable</h2>
                <p className="text-xs text-slate-400">
                  Time-based daily activities — long-term goals live separately in Quests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('calendar')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Full Calendar
              </button>
            </div>

            {actionableActivities.length === 0 ? (
              <EmptyState
                icon={<Clock className="h-5 w-5" />}
                title="No daily activities scheduled today"
                description="Add a recurring time-based activity or retake the setup survey to auto-build your weekly timetable."
                action={
                  <button
                    type="button"
                    onClick={openCreateActivity}
                    className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Activity
                  </button>
                }
              />
            ) : (
              <div className="space-y-2">
                {actionableActivities.map((act) => {
                  const done = act.completedDates.includes(today);
                  const awarded = act.xpAwardedDates.includes(today);
                  return (
                    <motion.div
                      key={act.id}
                      layout
                      className={`group flex items-start gap-3 rounded-xl border px-4 py-3.5 transition ${
                        done
                          ? 'border-white/[0.04] bg-white/[0.015] opacity-65'
                          : 'border-white/[0.07] bg-[#12161D] hover:border-white/[0.15]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleActivityCompleteForDate(act.id, today)}
                        className="mt-0.5 shrink-0 text-slate-400 transition hover:text-[var(--accent)]"
                        aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <div className="w-[96px] shrink-0 pt-0.5 font-mono-num text-xs font-semibold text-[var(--accent)]">
                        {act.startTime}–{act.endTime}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              done ? 'line-through text-slate-500' : 'text-slate-100'
                            }`}
                          >
                            {act.title}
                          </span>
                          {isItemNew(act.id) && <NewBadge />}
                          {act.reminderEnabled && (
                            <Bell className="h-3 w-3 text-slate-500" />
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <CategoryBadge category={act.category} />
                          <span className="text-[10px] text-slate-500">
                            {act.daysOfWeek.length === 7
                              ? 'Every day'
                              : act.daysOfWeek.map((d) => WEEKDAY_NAMES[d]).join(', ')}
                          </span>
                          {act.notes && (
                            <span className="truncate text-[11px] text-slate-500">{act.notes}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <span className="font-mono-num mr-1 hidden rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-slate-400 sm:inline">
                          {awarded ? `✓ ${act.xpReward} XP` : `+${act.xpReward} XP`}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditActivity(act)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-white"
                          title="Edit activity"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTimetableActivity(act.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                          title="Delete activity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Scheduled / Due Homework inside Daily Checklist */}
            {todayHomework.length > 0 && (
              <div className="border-t border-white/[0.06] pt-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Homework (Due / Planned Today)</span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('homework')}
                    className="text-[var(--accent)] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {todayHomework.map((hw) => (
                  <div
                    key={hw.id}
                    className={`flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] px-4 py-3 ${
                      hw.completed ? 'opacity-60' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHomeworkComplete(hw.id)}
                      className="shrink-0 text-slate-400 hover:text-[var(--accent)]"
                    >
                      {hw.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-sm font-medium ${hw.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {hw.title}
                      </div>
                      <div className="text-[11px] text-amber-200/80">
                        {getSubjectName(hw.subjectId)} • Due {hw.dueDate}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditHomework(hw)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-num shrink-0 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      {hw.xpAwarded ? `✓ ${hw.xpReward} XP` : `+${hw.xpReward} XP`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fixed Commitments (clearly separated) */}
          {fixedCommitments.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Fixed Commitments Today</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {fixedCommitments.map((fc) => (
                  <div
                    key={fc.id}
                    className="flex items-center justify-between rounded-xl border border-indigo-400/20 bg-indigo-500/[0.06] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-indigo-100">{fc.title}</div>
                      <div className="font-mono-num text-[11px] text-indigo-300/80">
                        {fc.startTime}–{fc.endTime}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditActivity(fc)}
                      className="rounded-lg p-1 text-indigo-300/70 hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Side Column */}
        <aside className="space-y-5 lg:col-span-4">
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

          <div className="surface-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
              <span>Timetable &amp; Survey</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Update your weekday availability or retake the 12-section setup survey.
            </p>
            <button
              type="button"
              onClick={onOpenScheduleStudio}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-muted)] px-4 py-2.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-on)]"
            >
              Adjust Schedule
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>

      {/* Add / Edit Activity Modal */}
      <Modal
        open={actModalOpen}
        onClose={() => setActModalOpen(false)}
        title={editingAct ? 'Edit Activity' : 'Add Timetable Activity'}
        subtitle="Set exact start/end times and recurring weekdays."
      >
        <form onSubmit={handleSaveActivity} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['actionable', 'fixed'] as ActivityKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActKind(k)}
                className={`rounded-xl border py-2 text-xs font-semibold ${
                  actKind === k ? 'accent-soft' : 'border-white/10 text-slate-400'
                }`}
              >
                {k === 'actionable' ? 'Actionable Activity' : 'Fixed Commitment'}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={actTitle}
            onChange={(e) => setActTitle(e.target.value)}
            placeholder="e.g., Japanese practice"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-400">
              Start Time
              <input
                type="time"
                required
                value={actStart}
                onChange={(e) => setActStart(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              End Time
              <input
                type="time"
                required
                value={actEnd}
                onChange={(e) => setActEnd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400 col-span-2 sm:col-span-1">
              Category
              <select
                value={actCategory}
                onChange={(e) => setActCategory(e.target.value as TaskCategory)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <div className="mb-1.5 text-xs text-slate-400">Recurring Weekdays</div>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_NAMES.map((name, idx) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`rounded-lg border px-2.5 py-1 text-xs ${
                    actDays.includes(idx) ? 'accent-soft' : 'border-white/10 text-slate-400'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {actKind === 'actionable' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                XP Reward:
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={actXp}
                  onChange={(e) => setActXp(Number(e.target.value))}
                  className="w-16 rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-xs text-slate-100"
                />
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={actReminder}
                  onChange={(e) => setActReminder(e.target.checked)}
                  className="accent-[#B5FF79]"
                />
                Reminder enabled
              </label>
            </div>
          )}

          <input
            type="text"
            value={actNotes}
            onChange={(e) => setActNotes(e.target.value)}
            placeholder="Optional notes..."
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300"
            >
              Cancel
            </button>
            <button type="submit" className="accent-btn rounded-xl px-5 py-2 text-xs">
              {editingAct ? 'Save Changes' : 'Add Activity'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
