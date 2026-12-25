import React, { useState } from 'react';
import {
  Plus,
  Swords,
  CheckCircle2,
  Circle,
  Pause,
  Archive,
  Play,
  Trash2,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import {
  GoalMilestone,
  GoalStatus,
  Quest,
  QuestType,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TaskCategory,
  TaskPriority,
} from '../types';
import { breakdownLocalGoal } from '../engine/localPlanner';
import { toLocalDateString } from '../lib/date';
import { generateId } from '../lib/validation';
import { CategoryBadge, EmptyState, Modal, PriorityBadge, XPBar, NewBadge } from '../components/ui/Primitives';

export function QuestsView() {
  const { quests, tasks, addQuest, updateQuest, deleteQuest, toggleMilestone, isItemNew } =
    useLifeOS();

  const [tab, setTab] = useState<'all' | 'main' | 'side' | 'archived'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Quest | null>(null);

  const [questType, setQuestType] = useState<QuestType>('main');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Learning');
  const [priority, setPriority] = useState<TaskPriority>('Must do');
  const [targetDate, setTargetDate] = useState('');
  const [milestonesText, setMilestonesText] = useState('');

  const openCreate = (type: QuestType = 'main') => {
    setEditing(null);
    setQuestType(type);
    setTitle('');
    setDescription('');
    setCategory('Learning');
    setPriority(type === 'main' ? 'Must do' : 'Should do');
    setTargetDate('');
    setMilestonesText('');
    setModalOpen(true);
  };

  const openEdit = (q: Quest) => {
    setEditing(q);
    setQuestType(q.questType);
    setTitle(q.title);
    setDescription(q.description);
    setCategory(q.category);
    setPriority(q.priority);
    setTargetDate(q.targetDate ?? '');
    setMilestonesText(q.milestones.map((m) => m.title).join('\n'));
    setModalOpen(true);
  };

  const handleSuggestMilestones = () => {
    if (!title.trim()) return;
    const suggested = breakdownLocalGoal({
      name: title.trim(),
      description: description.trim(),
      category,
    });
    setMilestonesText(suggested.map((m) => m.title).join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const lines = milestonesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const existingMap = new Map(
      (editing?.milestones ?? []).map((m) => [m.title.toLowerCase(), m])
    );
    const milestones: GoalMilestone[] = lines.map((line) => {
      const existing = existingMap.get(line.toLowerCase());
      return (
        existing ?? {
          id: generateId('ms'),
          title: line,
          completed: false,
          estimated_minutes: 30,
        }
      );
    });

    if (editing) {
      await updateQuest(editing.id, {
        questType,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        targetDate: targetDate || null,
        milestones,
      });
    } else {
      await addQuest({
        questType,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        startDate: toLocalDateString(),
        targetDate: targetDate || null,
        status: 'active',
        progressNotes: '',
        milestones,
      });
    }
    setModalOpen(false);
  };

  const filtered = quests.filter((q) => {
    if (tab === 'archived') return q.status === 'archived' || q.status === 'completed';
    if (q.status === 'archived') return false;
    if (tab === 'main') return q.questType === 'main';
    if (tab === 'side') return q.questType === 'side';
    return true;
  });

  const setStatus = async (q: Quest, status: GoalStatus) => {
    await updateQuest(q.id, { status });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">Quest Board</h1>
          <p className="mt-1 text-sm text-slate-400">
            Organize long-term ambitions as Main Quests and supporting goals as Side Quests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openCreate('side')}
            className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08]"
          >
            + Side Quest
          </button>
          <button
            type="button"
            onClick={() => openCreate('main')}
            className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            New Main Quest
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'Active Board' },
            { id: 'main', label: 'Main Quests' },
            { id: 'side', label: 'Side Quests' },
            { id: 'archived', label: 'Completed / Archived' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
              tab === t.id
                ? 'accent-soft'
                : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Quest Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Swords className="h-5 w-5" />}
          title="No quests in this view"
          description="Create a Main Quest (e.g., Clear JLPT N5, Improve DSA) or a Side Quest (e.g., Apply for internships)."
          action={
            <button
              type="button"
              onClick={() => openCreate('main')}
              className="accent-btn rounded-xl px-4 py-2 text-xs"
            >
              Create Main Quest
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((q) => {
            const doneMs = q.milestones.filter((m) => m.completed).length;
            const totalMs = q.milestones.length;
            const pct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : q.status === 'completed' ? 100 : 0;
            const linkedTasks = tasks.filter((t) => t.linkedQuestId === q.id);
            const linkedDone = linkedTasks.filter((t) => t.completed).length;

            return (
              <div
                key={q.id}
                className={`surface-card flex flex-col rounded-2xl p-5 ${
                  q.questType === 'main' ? 'border-[var(--accent-border)]/40' : ''
                } ${q.status === 'paused' ? 'opacity-75' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        q.questType === 'main'
                          ? 'accent-soft'
                          : 'border border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {q.questType === 'main' ? 'Main Quest' : 'Side Quest'}
                    </span>
                    <CategoryBadge category={q.category} />
                    <PriorityBadge priority={q.priority} />
                    {q.status !== 'active' && (
                      <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                        {q.status}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(q)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-100"
                      title="Edit quest"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {q.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => setStatus(q, 'paused')}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-amber-300"
                        title="Pause quest"
                      >
                        <Pause className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStatus(q, 'active')}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-[var(--accent)]"
                        title="Resume quest"
                      >
                        <Play className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {q.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => setStatus(q, 'archived')}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white/5 hover:text-slate-200"
                        title="Archive quest"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteQuest(q.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                      title="Delete quest"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 flex items-center gap-2 font-display text-lg font-bold text-white">
                  <span>{q.title}</span>
                  {isItemNew(q.id) && <NewBadge />}
                </h3>
                {q.description && (
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{q.description}</p>
                )}

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {doneMs}/{totalMs} milestones • {linkedDone}/{linkedTasks.length} linked tasks
                    </span>
                    <span className="font-mono-num font-bold text-[var(--accent)]">{pct}%</span>
                  </div>
                  <XPBar percent={pct} height={6} />
                </div>

                {/* Milestones */}
                {q.milestones.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-3">
                    {q.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMilestone(q.id, m.id)}
                        className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/[0.04]"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                        )}
                        <span
                          className={`text-xs ${
                            m.completed ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between pt-3 text-[11px] text-slate-500">
                  <span>Started {q.startDate}</span>
                  <span>{q.targetDate ? `Target ${q.targetDate}` : 'No target date'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Quest' : 'Create Quest'}
        subtitle="Break large ambitions into clear, trackable milestones."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['main', 'side'] as QuestType[]).map((qt) => (
              <button
                key={qt}
                type="button"
                onClick={() => setQuestType(qt)}
                className={`rounded-xl border py-2 text-xs font-semibold transition ${
                  questType === qt
                    ? 'accent-soft'
                    : 'border-white/10 bg-white/[0.02] text-slate-400'
                }`}
              >
                {qt === 'main' ? 'Main Quest' : 'Side Quest'}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Quest Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Clear JLPT N5"
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this quest matters and what completion looks like..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                Milestones (one per line)
              </label>
              <button
                type="button"
                onClick={handleSuggestMilestones}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
              >
                <Sparkles className="h-3 w-3" />
                Auto-suggest steps
              </button>
            </div>
            <textarea
              rows={4}
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder="Milestone 1&#10;Milestone 2&#10;Milestone 3"
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button type="submit" className="accent-btn rounded-xl px-5 py-2 text-xs">
              {editing ? 'Save Quest' : 'Create Quest'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
