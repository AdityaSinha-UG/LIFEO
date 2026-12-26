import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Trash2,
  CalendarClock,
  SlidersHorizontal,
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
import {
  detectScheduleConflicts,
  minutesToTime,
  timeToMinutes,
} from '../engine/scheduleEngine';
import { CalendarEvent, TASK_CATEGORIES, Task, TaskCategory } from '../types';
import { CategoryBadge, Modal } from '../components/ui/Primitives';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 - 23:00

export function CalendarView({
  onEditTask,
  onAddTask,
  onOpenScheduleStudio,
}: {
  onEditTask: (task: Task) => void;
  onAddTask: (dateStr: string) => void;
  onOpenScheduleStudio: () => void;
}) {
  const {
    selectedDate,
    setSelectedDate,
    tasks,
    calendarEvents,
    timetableActivities,
    homework,
    profile,
    toggleTaskComplete,
    updateTask,
    addCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
  } = useLifeOS();

  const today = toLocalDateString();
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [calendarCursor, setCalendarCursor] = useState<Date>(() => parseLocalDate(selectedDate));
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(selectedDate);
  const [evStart, setEvStart] = useState('18:00');
  const [evEnd, setEvEnd] = useState('19:00');
  const [evCategory, setEvCategory] = useState<TaskCategory>('Personal');
  const [evNotes, setEvNotes] = useState('');

  const selectedWeekday = parseLocalDate(selectedDate).getDay();
  const weekdaySchedule =
    profile.survey?.weekdaySchedules.find((s) => s.dayOfWeek === selectedWeekday) ?? null;

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.taskDate === selectedDate),
    [tasks, selectedDate]
  );
  const scheduledTasks = dayTasks.filter((t) => Boolean(t.startTime));
  const unscheduledTasks = dayTasks.filter((t) => !t.startTime);

  const dayEvents = useMemo(
    () => calendarEvents.filter((e) => e.date === selectedDate),
    [calendarEvents, selectedDate]
  );

  const dayHomeworkDue = useMemo(
    () => homework.filter((h) => h.dueDate === selectedDate),
    [homework, selectedDate]
  );

  const dayTimetable = useMemo(
    () =>
      timetableActivities.filter(
        (a) => a.active && a.daysOfWeek.includes(selectedWeekday)
      ),
    [timetableActivities, selectedWeekday]
  );

  const conflicts = useMemo(
    () =>
      detectScheduleConflicts({
        date: selectedDate,
        tasks,
        events: calendarEvents,
        weekdaySchedule,
      }),
    [selectedDate, tasks, calendarEvents, weekdaySchedule]
  );

  const weekDates = useMemo(() => {
    const base = parseLocalDate(selectedDate);
    const startOffset = -base.getDay();
    return Array.from({ length: 7 }, (_, i) => addDays(selectedDate, startOffset + i));
  }, [selectedDate]);

  const monthCells = useMemo(
    () => getCalendarMonthGrid(calendarCursor.getFullYear(), calendarCursor.getMonth()),
    [calendarCursor]
  );

  const openCreateEvent = (dateStr: string, hour?: number) => {
    setEditingEvent(null);
    setEvTitle('');
    setEvDate(dateStr);
    const startH = hour ?? 18;
    setEvStart(`${String(startH).padStart(2, '0')}:00`);
    setEvEnd(`${String(Math.min(23, startH + 1)).padStart(2, '0')}:00`);
    setEvCategory('Personal');
    setEvNotes('');
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setEvTitle(ev.title);
    setEvDate(ev.date);
    setEvStart(ev.startTime);
    setEvEnd(ev.endTime);
    setEvCategory(ev.category);
    setEvNotes(ev.notes);
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    if (editingEvent) {
      await updateCalendarEvent(editingEvent.id, {
        title: evTitle.trim(),
        date: evDate,
        startTime: evStart,
        endTime: evEnd,
        category: evCategory,
        notes: evNotes.trim(),
      });
    } else {
      await addCalendarEvent({
        title: evTitle.trim(),
        date: evDate,
        startTime: evStart,
        endTime: evEnd,
        category: evCategory,
        notes: evNotes.trim(),
      });
    }
    setEventModalOpen(false);
  };

  const handleDropOnHour = async (hour: number) => {
    if (!dragTaskId) return;
    const task = tasks.find((t) => t.id === dragTaskId);
    setDragTaskId(null);
    if (!task) return;
    const startMinutes = hour * 60;
    const endMinutes = Math.min(23 * 60 + 55, startMinutes + Math.max(15, task.estimatedMinutes));
    await updateTask(task.id, {
      taskDate: selectedDate,
      startTime: minutesToTime(startMinutes),
      endTime: minutesToTime(endMinutes),
      preferredTime: hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening',
    });
  };

  const goDate = (d: string) => {
    setSelectedDate(d);
    setCalendarCursor(parseLocalDate(d));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">My Calendar</h1>
          <p className="mt-1 text-sm text-slate-400">
            Daily, weekly &amp; monthly schedule synced with your checklist and conflict detection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenScheduleStudio}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-200 hover:border-[var(--accent-border)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Weekday Schedule
          </button>
          <button
            type="button"
            onClick={() => openCreateEvent(selectedDate)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-100 hover:border-[var(--accent-border)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Event
          </button>
          <button
            type="button"
            onClick={() => onAddTask(selectedDate)}
            className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        </div>
      </div>

      {/* View Switcher & Date Navigation */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex items-center gap-1.5">
          {(['daily', 'weekly', 'monthly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                viewMode === m
                  ? 'accent-soft'
                  : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              viewMode === 'monthly'
                ? setCalendarCursor(
                    new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1)
                  )
                : goDate(addDays(selectedDate, viewMode === 'weekly' ? -7 : -1))
            }
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Previous period"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center font-display text-sm font-semibold text-white">
            {viewMode === 'monthly'
              ? formatMonthYear(calendarCursor)
              : formatRelativeDayLabel(selectedDate)}
          </span>
          <button
            type="button"
            onClick={() =>
              viewMode === 'monthly'
                ? setCalendarCursor(
                    new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1)
                  )
                : goDate(addDays(selectedDate, viewMode === 'weekly' ? 7 : 1))
            }
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Next period"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goDate(today)}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/5"
          >
            Today
          </button>
        </div>
      </div>

      {/* Real-time Conflict Warning */}
      {dayHomeworkDue.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <span className="font-semibold text-amber-300">Homework Due ({selectedDate}):</span>
          {dayHomeworkDue.map((hw) => (
            <span
              key={hw.id}
              className={`rounded-md border px-2 py-0.5 text-[11px] ${
                hw.completed
                  ? 'border-white/15 bg-white/5 text-slate-400 line-through'
                  : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
              }`}
            >
              {hw.title}
            </span>
          ))}
        </div>
      )}

      {viewMode === 'daily' && conflicts.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <span>
              {conflicts.length} Schedule Conflict{conflicts.length === 1 ? '' : 's'} Detected
            </span>
          </div>
          {conflicts.map((c) => (
            <p key={c.id} className="text-[11px] text-amber-100/90">
              • <strong>{c.firstTitle}</strong> overlaps <strong>{c.secondTitle}</strong> ({c.overlapWindow}) — {c.reason}
            </p>
          ))}
        </div>
      )}

      {/* DAILY VIEW */}
      {viewMode === 'daily' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Hourly Time Slot Grid */}
          <div className="surface-card rounded-2xl p-4 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span>Click any hour to add an event, or drag a task from the right panel onto a slot.</span>
              <span className="font-mono-num text-[11px] text-slate-500">{selectedDate}</span>
            </div>

            <div className="divide-y divide-white/[0.05]">
              {HOURS.map((hour) => {
                const slotLabel = `${String(hour).padStart(2, '0')}:00`;
                const slotMin = hour * 60;
                const slotEnd = slotMin + 60;

                const isBusy =
                  weekdaySchedule?.hasCommitment &&
                  (timeToMinutes(weekdaySchedule.busyStart) ?? 9999) < slotEnd &&
                  (timeToMinutes(weekdaySchedule.busyEnd) ?? -1) > slotMin;

                const hourEvents = dayEvents.filter((ev) => {
                  const s = timeToMinutes(ev.startTime);
                  return s !== null && Math.floor(s / 60) === hour;
                });

                const hourActivities = dayTimetable.filter((a) => {
                  const s = timeToMinutes(a.startTime);
                  return s !== null && Math.floor(s / 60) === hour;
                });

                const hourTasks = scheduledTasks.filter((t) => {
                  const s = timeToMinutes(t.startTime);
                  return s !== null && Math.floor(s / 60) === hour;
                });

                return (
                  <div
                    key={hour}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnHour(hour)}
                    onClick={() => openCreateEvent(selectedDate, hour)}
                    className={`group flex min-h-[52px] cursor-pointer items-stretch gap-3 py-1.5 transition hover:bg-white/[0.025] ${
                      isBusy ? 'bg-indigo-500/[0.05]' : ''
                    }`}
                  >
                    <div className="w-12 shrink-0 pt-0.5 font-mono-num text-[11px] text-slate-500">
                      {slotLabel}
                    </div>
                    <div className="flex flex-1 flex-wrap items-center gap-1.5">
                      {isBusy &&
                        Math.floor((timeToMinutes(weekdaySchedule?.busyStart) ?? 0) / 60) ===
                          hour && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200">
                            <CalendarClock className="h-3 w-3" />
                            {weekdaySchedule?.commitmentLabel} ({weekdaySchedule?.busyStart}–
                            {weekdaySchedule?.busyEnd})
                          </span>
                        )}

                      {hourActivities.map((a) => (
                        <span
                          key={a.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                            a.kind === 'fixed'
                              ? 'border-indigo-400/30 bg-indigo-500/15 text-indigo-200'
                              : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <span className="font-mono-num">{a.startTime}</span>
                          <span>{a.title}</span>
                        </span>
                      ))}

                      {hourEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditEvent(ev);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
                        >
                          <span className="font-mono-num">{ev.startTime}</span>
                          <span>{ev.title}</span>
                        </button>
                      ))}

                      {hourTasks.map((t) => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDragTaskId(t.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditTask(t);
                          }}
                          className={`inline-flex cursor-grab items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                            t.completed
                              ? 'border-white/10 bg-white/[0.03] text-slate-500 line-through'
                              : 'accent-soft'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTaskComplete(t.id);
                            }}
                          >
                            {t.completed ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Circle className="h-3 w-3" />
                            )}
                          </button>
                          <span className="font-mono-num">{t.startTime}</span>
                          <span>{t.title}</span>
                        </div>
                      ))}

                      <span className="ml-auto hidden text-[10px] text-slate-600 group-hover:inline">
                        + Add at {slotLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unscheduled Checklist Tasks (drag source) */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="surface-card rounded-2xl p-4">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-white">
                  Unscheduled Tasks ({unscheduledTasks.length})
                </h3>
              </div>
              <p className="mb-3 text-[11px] text-slate-500">
                Drag any task onto an hour slot, or click to assign a time.
              </p>

              {unscheduledTasks.length === 0 ? (
                <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-xs text-slate-500">
                  All checklist tasks for this date are scheduled (or none added yet).
                </p>
              ) : (
                <div className="space-y-2">
                  {unscheduledTasks.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDragTaskId(t.id)}
                      onClick={() => onEditTask(t)}
                      className={`cursor-grab rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 transition hover:border-[var(--accent-border)] ${
                        t.completed ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTaskComplete(t.id);
                          }}
                          className="text-slate-400 hover:text-[var(--accent)]"
                        >
                          {t.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <span
                          className={`truncate text-xs font-medium ${
                            t.completed ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {t.title}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <CategoryBadge category={t.category} />
                        <span className="font-mono-num text-[10px] text-slate-500">
                          {t.estimatedMinutes}m
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* WEEKLY VIEW */}
      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekDates.map((d) => {
            const wd = parseLocalDate(d).getDay();
            const sched = profile.survey?.weekdaySchedules.find((s) => s.dayOfWeek === wd);
            const dt = tasks.filter((t) => t.taskDate === d);
            const de = calendarEvents.filter((e) => e.date === d);
            const isActive = d === selectedDate;
            const isToday = d === today;
            return (
              <div
                key={d}
                onClick={() => goDate(d)}
                className={`surface-card flex min-h-[200px] cursor-pointer flex-col rounded-2xl p-3 transition ${
                  isActive ? 'border-[var(--accent-border)]' : 'hover:border-white/20'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase text-slate-400">
                    {formatShortWeekday(d)}
                  </span>
                  <span
                    className={`font-mono-num rounded-md px-1.5 py-0.5 text-xs font-bold ${
                      isToday ? 'accent-soft' : 'text-slate-200'
                    }`}
                  >
                    {Number(d.slice(8, 10))}
                  </span>
                </div>
                {sched?.hasCommitment && (
                  <div className="mb-1.5 rounded-lg bg-indigo-500/15 px-2 py-1 text-[10px] text-indigo-200">
                    {sched.commitmentLabel} {sched.busyStart}
                  </div>
                )}
                <div className="space-y-1">
                  {de.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditEvent(ev);
                      }}
                      className="truncate rounded-md bg-sky-500/15 px-2 py-1 text-[10px] text-sky-200"
                    >
                      {ev.startTime} {ev.title}
                    </div>
                  ))}
                  {dt.map((t) => (
                    <div
                      key={t.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditTask(t);
                      }}
                      className={`truncate rounded-md px-2 py-1 text-[10px] ${
                        t.completed
                          ? 'bg-white/[0.03] text-slate-500 line-through'
                          : 'bg-[var(--accent-muted)] text-[var(--accent)]'
                      }`}
                    >
                      {t.startTime ? `${t.startTime} ` : ''}
                      {t.title}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCreateEvent(d);
                  }}
                  className="mt-auto pt-2 text-left text-[10px] text-slate-500 hover:text-[var(--accent)]"
                >
                  + Event
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTHLY VIEW */}
      {viewMode === 'monthly' && (
        <div className="surface-card rounded-2xl p-4">
          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const dt = tasks.filter((t) => t.taskDate === cell.dateStr);
              const done = dt.filter((t) => t.completed).length;
              const de = calendarEvents.filter((e) => e.date === cell.dateStr);
              const dhw = homework.filter((h) => h.dueDate === cell.dateStr);
              const isSelected = cell.dateStr === selectedDate;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => {
                    goDate(cell.dateStr);
                    setViewMode('daily');
                  }}
                  className={`flex min-h-[68px] flex-col items-start rounded-xl border p-2 text-left transition ${
                    isSelected
                      ? 'border-[var(--accent-border)] bg-[var(--accent-muted)]'
                      : cell.inCurrentMonth
                      ? 'border-white/[0.06] bg-white/[0.02] hover:border-white/20'
                      : 'border-transparent opacity-40'
                  }`}
                >
                  <span className="font-mono-num text-xs font-semibold text-slate-200">
                    {cell.day}
                  </span>
                  <div className="mt-auto flex flex-wrap gap-1">
                    {dt.length > 0 && (
                      <span className="font-mono-num rounded bg-[var(--accent-muted)] px-1 text-[9px] text-[var(--accent)]">
                        {done}/{dt.length}
                      </span>
                    )}
                    {de.length > 0 && (
                      <span className="font-mono-num rounded bg-sky-500/20 px-1 text-[9px] text-sky-300">
                        {de.length} ev
                      </span>
                    )}
                    {dhw.length > 0 && (
                      <span className="font-mono-num rounded bg-amber-500/20 px-1 text-[9px] text-amber-300">
                        {dhw.length} hw
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Event Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'New Calendar Event'}
        subtitle="Conflicts with tasks or weekday commitments are flagged automatically."
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <input
            autoFocus
            type="text"
            required
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Event title"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="date"
              required
              value={evDate}
              onChange={(e) => setEvDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
            />
            <input
              type="time"
              required
              value={evStart}
              onChange={(e) => setEvStart(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
            />
            <input
              type="time"
              required
              value={evEnd}
              onChange={(e) => setEvEnd(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <select
            value={evCategory}
            onChange={(e) => setEvCategory(e.target.value as TaskCategory)}
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
          >
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            value={evNotes}
            onChange={(e) => setEvNotes(e.target.value)}
            placeholder="Optional notes..."
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
          />
          <div className="flex items-center justify-between pt-2">
            {editingEvent ? (
              <button
                type="button"
                onClick={async () => {
                  await deleteCalendarEvent(editingEvent.id);
                  setEventModalOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="accent-btn rounded-xl px-5 py-2 text-xs">
                {editingEvent ? 'Save Event' : 'Add Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
