import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  CalendarDays,
  BookOpen,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { HomeworkItem } from '../types';
import { toLocalDateString } from '../lib/date';
import { EmptyState, NewBadge } from '../components/ui/Primitives';

export function HomeworkView({
  onAddHomework,
  onEditHomework,
}: {
  onAddHomework: () => void;
  onEditHomework: (item: HomeworkItem) => void;
}) {
  const { homework, subjects, toggleHomeworkComplete, deleteHomework, isItemNew } = useLifeOS();
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all'>('active');

  const today = toLocalDateString();

  const filtered = useMemo(() => {
    return homework.filter((h) => {
      if (subjectFilter !== 'all' && h.subjectId !== subjectFilter) return false;
      if (statusFilter === 'active' && h.completed) return false;
      if (statusFilter === 'completed' && !h.completed) return false;
      return true;
    });
  }, [homework, subjectFilter, statusFilter]);

  // Group by subject for clean homework history per subject
  const grouped = useMemo(() => {
    const map = new Map<string, HomeworkItem[]>();
    for (const h of filtered) {
      const list = map.get(h.subjectId) ?? [];
      list.push(h);
      map.set(h.subjectId, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const getSubjectName = (id: string) =>
    subjects.find((s) => s.id === id)?.name ?? 'General';
  const getSubjectColor = (id: string) =>
    subjects.find((s) => s.id === id)?.color ?? '#B5FF79';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">Homework</h1>
          <p className="mt-1 text-sm text-slate-400">
            Subject-organized assignments with real calendar deadlines and 2–3 XP rewards on completion.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddHomework}
          className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" />
          Add Homework
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['active', 'completed', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? 'accent-soft'
                  : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#10141A] px-3 py-1.5 text-xs text-slate-200 focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Grouped Homework List */}
      {grouped.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No homework here"
          description="Click Add Homework to record an assignment with a calendar due date."
          action={
            <button
              type="button"
              onClick={onAddHomework}
              className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Homework
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(([subjId, items]) => (
            <section key={subjId} className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: getSubjectColor(subjId) }}
                />
                <h2 className="font-display text-base font-bold text-white">
                  {getSubjectName(subjId)}
                </h2>
                <span className="font-mono-num text-xs text-slate-500">({items.length})</span>
              </div>

              <div className="space-y-2">
                {items.map((hw) => {
                  const isOverdue = !hw.completed && hw.dueDate < today;
                  const isDueToday = !hw.completed && hw.dueDate === today;
                  return (
                    <div
                      key={hw.id}
                      className={`flex flex-wrap items-start gap-3 rounded-xl border p-3.5 transition ${
                        hw.completed
                          ? 'border-white/[0.04] bg-white/[0.015] opacity-65'
                          : 'border-white/[0.07] bg-[#0E1218] hover:border-white/[0.15]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleHomeworkComplete(hw.id)}
                        className="mt-0.5 shrink-0 text-slate-400 hover:text-[var(--accent)]"
                        aria-label={hw.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {hw.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[var(--accent)]" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              hw.completed ? 'line-through text-slate-500' : 'text-slate-100'
                            }`}
                          >
                            {hw.title}
                          </span>
                          {isItemNew(hw.id) && <NewBadge />}
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-num text-[10px] font-semibold ${
                              isOverdue
                                ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
                                : isDueToday
                                ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                                : 'border-white/10 bg-white/[0.03] text-slate-300'
                            }`}
                          >
                            <CalendarDays className="h-3 w-3" />
                            Due {hw.dueDate}
                          </span>
                          {hw.plannedWorkDate && (
                            <span className="font-mono-num rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">
                              Plan: {hw.plannedWorkDate}
                              {hw.plannedStartTime ? ` ${hw.plannedStartTime}` : ''}
                            </span>
                          )}
                        </div>
                        {hw.description && (
                          <p className="mt-1 text-xs text-slate-400">{hw.description}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <span className="font-mono-num mr-1 rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] text-slate-300">
                          {hw.xpAwarded ? `✓ ${hw.xpReward} XP` : `+${hw.xpReward} XP`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onEditHomework(hw)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-white"
                          title="Edit homework"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHomework(hw.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                          title="Delete homework"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
