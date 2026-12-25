import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  ArrowRightCircle,
  RefreshCw,
  CalendarDays,
  Swords,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import {
  addDays,
  formatMonthYear,
  formatRelativeDayLabel,
  formatShortWeekday,
  getCalendarMonthGrid,
  parseLocalDate,
  toLocalDateString,
} from '../lib/date';
import { Task } from '../types';
import { CategoryBadge, PriorityBadge, XPBar, EmptyState, NewBadge } from '../components/ui/Primitives';

export function PlannerView({
  onAddTask,
  onEditTask,
}: {
  onAddTask: (dateStr: string) => void;
  onEditTask: (task: Task) => void;
}) {
  const {
    selectedDate,
    setSelectedDate,
    tasks,
    quests,
    routines,
    xpEvents,
    addTask,
    toggleTaskComplete,
    deleteTask,
    rescheduleTask,
    addRoutineTasksForDate,
    isItemNew,
  } = useLifeOS();

  const today = toLocalDateString();
  const [quickTitle, setQuickTitle] = useState('');
  const [showMonthGrid, setShowMonthGrid] = useState(false);
  const [calendarCursor, setCalendarCursor] = useState<Date>(() => parseLocalDate(selectedDate));

  const dateTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.taskDate === selectedDate)
        .sort((a, b) => Number(a.completed) - Number(b.completed) || a.sortOrder - b.sortOrder),
    [tasks, selectedDate]
  );

  const completedCount = dateTasks.filter((t) => t.completed).length;
  const unfinishedCount = dateTasks.length - completedCount;
  const completionPct =
    dateTasks.length > 0 ? Math.round((completedCount / dateTasks.length) * 100) : 0;
  const xpForDate = xpEvents
    .filter((e) => e.taskDate === selectedDate)
    .reduce((sum, e) => sum + e.amount, 0);

  // 7-day strip centered around selectedDate
  const weekStrip = useMemo(() => {
    const days: string[] = [];
    for (let i = -3; i <= 3; i += 1) days.push(addDays(selectedDate, i));
    return days;
  }, [selectedDate]);

  const monthCells = useMemo(
    () => getCalendarMonthGrid(calendarCursor.getFullYear(), calendarCursor.getMonth()),
    [calendarCursor]
  );

  const dayStatusMap = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      const entry = map.get(t.taskDate) ?? { total: 0, done: 0 };
      entry.total += 1;
      if (t.completed) entry.done += 1;
      map.set(t.taskDate, entry);
    }
    return map;
  }, [tasks]);

  const mainQuests = quests.filter((q) => q.questType === 'main' && q.status === 'active');
  const sideQuests = quests.filter((q) => q.questType === 'side' && q.status === 'active');

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    await addTask({
      taskDate: selectedDate,
      title,
      category: 'Personal',
      priority: 'Should do',
      estimatedMinutes: 25,
      source: 'manual',
    });
    setQuickTitle('');
  };

  const goToDate = (d: string) => {
    setSelectedDate(d);
    setCalendarCursor(parseLocalDate(d));
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">Daily Planner</h1>
          <p className="mt-1 text-sm text-slate-400">
            Date-controlled checklists — navigate any past, present, or future date.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => goToDate(addDays(today, -1))}
            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              selectedDate === addDays(today, -1)
                ? 'accent-soft'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            Yesterday
          </button>
          <button
            type="button"
            onClick={() => goToDate(today)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              selectedDate === today
                ? 'accent-soft'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => goToDate(addDays(today, 1))}
            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              selectedDate === addDays(today, 1)
                ? 'accent-soft'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            Tomorrow
          </button>
          <button
            type="button"
            onClick={() => setShowMonthGrid((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            {showMonthGrid ? 'Hide Calendar' : 'Month Calendar'}
          </button>
        </div>
      </div>

      {/* Week Strip */}
      <div className="surface-card rounded-2xl p-3">
        <div className="mb-3 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => goToDate(addDays(selectedDate, -7))}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-center">
            <div className="font-display text-sm font-semibold text-white">
              {formatRelativeDayLabel(selectedDate)}
            </div>
            <div className="font-mono-num text-[11px] text-slate-500">{selectedDate}</div>
          </div>
          <button
            type="button"
            onClick={() => goToDate(addDays(selectedDate, 7))}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekStrip.map((d) => {
            const active = d === selectedDate;
            const isToday = d === today;
            const stat = dayStatusMap.get(d);
            const dayNum = Number(d.slice(8, 10));
            return (
              <button
                key={d}
                type="button"
                onClick={() => goToDate(d)}
                className={`flex flex-col items-center rounded-xl border py-2.5 transition ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-muted)] text-[var(--accent)]'
                    : 'border-transparent bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <span className="text-[10px] uppercase tracking-wider opacity-75">
                  {formatShortWeekday(d)}
                </span>
                <span className={`mt-0.5 font-mono-num text-sm font-bold ${isToday && !active ? 'text-[var(--accent)]' : ''}`}>
                  {dayNum}
                </span>
                <div className="mt-1 flex h-1.5 items-center gap-0.5">
                  {stat && stat.total > 0 && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        stat.done === stat.total ? 'bg-[var(--accent)]' : 'bg-amber-400/80'
                      }`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Expandable Month Grid */}
        <AnimatePresence>
          {showMonthGrid && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-white/[0.06] pt-4 mt-4"
            >
              <div className="mb-3 flex items-center justify-between px-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarCursor(
                      new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1)
                    )
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-display text-sm font-semibold text-slate-100">
                  {formatMonthYear(calendarCursor)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarCursor(
                      new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1)
                    )
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-slate-500">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell) => {
                  const active = cell.dateStr === selectedDate;
                  const stat = dayStatusMap.get(cell.dateStr);
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => {
                        goToDate(cell.dateStr);
                        setShowMonthGrid(false);
                      }}
                      className={`flex flex-col items-center rounded-lg py-1.5 text-xs transition ${
                        active
                          ? 'accent-soft font-bold'
                          : cell.inCurrentMonth
                          ? 'text-slate-200 hover:bg-white/[0.06]'
                          : 'text-slate-600 hover:bg-white/[0.03]'
                      }`}
                    >
                      <span className="font-mono-num">{cell.day}</span>
                      {stat && stat.total > 0 && (
                        <span
                          className={`mt-0.5 h-1 w-4 rounded-full ${
                            stat.done === stat.total ? 'bg-[var(--accent)]' : 'bg-amber-400/70'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Summary Bar */}
      <div className="surface-card grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-3 sm:items-center">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Daily Completion</span>
            <span className="font-mono-num font-bold text-[var(--accent)]">{completionPct}%</span>
          </div>
          <XPBar percent={completionPct} height={8} className="mt-2" />
        </div>
        <div className="flex items-center gap-5 sm:justify-center">
          <div>
            <div className="font-mono-num text-lg font-bold text-white">{completedCount}</div>
            <div className="text-[11px] text-slate-500">Completed</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-bold text-slate-300">{unfinishedCount}</div>
            <div className="text-[11px] text-slate-500">Remaining</div>
          </div>
          <div>
            <div className="font-mono-num text-lg font-bold text-[var(--accent)]">+{xpForDate}</div>
            <div className="text-[11px] text-slate-500">XP Earned</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {routines.some((r) => r.active) && (
            <button
              type="button"
              onClick={() => addRoutineTasksForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300 transition hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Load Routines
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddTask(selectedDate)}
            className="accent-btn inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Detailed
          </button>
        </div>
      </div>

      {/* Quick Add Bar */}
      <form onSubmit={handleQuickAdd} className="flex gap-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={`Quick-add a task for ${formatRelativeDayLabel(selectedDate)}...`}
          className="flex-1 rounded-xl border border-white/10 bg-[#10141A] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
        />
        <button type="submit" className="accent-btn rounded-xl px-5 py-3 text-xs">
          Quick Add
        </button>
      </form>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-2.5 lg:col-span-2">
          {dateTasks.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title={`No tasks planned for ${formatRelativeDayLabel(selectedDate)}`}
              description="Use quick-add above, add a detailed task, or pull in your active recurring routines."
              action={
                <button
                  type="button"
                  onClick={() => onAddTask(selectedDate)}
                  className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </button>
              }
            />
          ) : (
            <AnimatePresence>
              {dateTasks.map((task) => {
                const linkedQuest = quests.find((q) => q.id === task.linkedQuestId);
                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className={`surface-card-interactive group flex items-start gap-3 rounded-2xl p-4 ${
                      task.completed ? 'opacity-60' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      className="mt-0.5 shrink-0 text-slate-400 transition hover:text-[var(--accent)]"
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
                        className={`flex items-center gap-2 text-sm font-medium ${
                          task.completed ? 'text-slate-500 line-through' : 'text-slate-100'
                        }`}
                      >
                        <span>{task.title}</span>
                        {isItemNew(task.id) && <NewBadge />}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <CategoryBadge category={task.category} />
                        <PriorityBadge priority={task.priority} />
                        <span className="font-mono-num text-[11px] text-slate-500">
                          {task.estimatedMinutes}m
                        </span>
                        {task.preferredTime && (
                          <span className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-400">
                            {task.preferredTime}
                          </span>
                        )}
                        {linkedQuest && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-muted)] px-1.5 py-0.5 text-[10px] text-[var(--accent)]">
                            <Swords className="h-2.5 w-2.5" />
                            {linkedQuest.title}
                          </span>
                        )}
                        {task.postponedCount > 0 && (
                          <span className="text-[10px] text-amber-400/90">
                            Postponed {task.postponedCount}×
                          </span>
                        )}
                      </div>
                      {task.notes && (
                        <p className="mt-1.5 text-xs text-slate-500">{task.notes}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1 opacity-80 transition group-hover:opacity-100">
                      <span className="font-mono-num mr-1 hidden rounded-md border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 text-[10px] text-slate-400 sm:inline">
                        {task.xpAwarded ? '✓ 1 XP' : '+1 XP'}
                      </span>
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => rescheduleTask(task.id, addDays(selectedDate, 1), true)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-amber-300"
                          title="Postpone to next day"
                          aria-label="Postpone to next day"
                        >
                          <ArrowRightCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-100"
                        title="Edit task"
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Right: Active Quests Panel */}
        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Main Quests
            </h3>
            {mainQuests.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No active main quests.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {mainQuests.map((q) => (
                  <li key={q.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <div className="text-xs font-semibold text-slate-200">{q.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{q.category}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-card rounded-2xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Side Quests
            </h3>
            {sideQuests.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No active side quests.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sideQuests.map((q) => (
                  <li key={q.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <div className="text-xs font-semibold text-slate-200">{q.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{q.category}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
