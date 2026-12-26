import React, { useState, useEffect } from 'react';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  Task,
  TaskCategory,
  TaskPriority,
} from '../types';
import { Modal } from './ui/Primitives';
import { useLifeOS } from '../state/LifeOSContext';

export function TaskFormModal({
  open,
  onClose,
  initialTask,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  initialTask?: Task | null;
  defaultDate: string;
}) {
  const { addTask, updateTask, quests } = useLifeOS();
  const [title, setTitle] = useState('');
  const [taskDate, setTaskDate] = useState(defaultDate);
  const [category, setCategory] = useState<TaskCategory>('Learning');
  const [priority, setPriority] = useState<TaskPriority>('Should do');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [preferredTime, setPreferredTime] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [linkedQuestId, setLinkedQuestId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setTaskDate(initialTask.taskDate);
      setCategory(initialTask.category);
      setPriority(initialTask.priority);
      setEstimatedMinutes(initialTask.estimatedMinutes);
      setPreferredTime(initialTask.preferredTime ?? '');
      setStartTime(initialTask.startTime ?? '');
      setEndTime(initialTask.endTime ?? '');
      setLinkedQuestId(initialTask.linkedQuestId ?? '');
      setNotes(initialTask.notes);
    } else {
      setTitle('');
      setTaskDate(defaultDate);
      setCategory('Learning');
      setPriority('Should do');
      setEstimatedMinutes(30);
      setPreferredTime('');
      setStartTime('');
      setEndTime('');
      setLinkedQuestId('');
      setNotes('');
    }
  }, [open, initialTask, defaultDate]);

  const activeQuests = quests.filter((q) => q.status === 'active');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (initialTask) {
      await updateTask(initialTask.id, {
        title: title.trim(),
        taskDate,
        category,
        priority,
        estimatedMinutes,
        preferredTime: preferredTime.trim() || null,
        startTime: startTime || null,
        endTime: endTime || null,
        linkedQuestId: linkedQuestId || null,
        notes: notes.trim(),
      });
    } else {
      await addTask({
        taskDate,
        title: title.trim(),
        category,
        priority,
        estimatedMinutes,
        preferredTime: preferredTime.trim() || null,
        startTime: startTime || null,
        endTime: endTime || null,
        linkedQuestId: linkedQuestId || null,
        notes: notes.trim(),
        source: 'manual',
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTask ? 'Edit Task' : 'Add Task'}
      subtitle="Checklist-first planning — time blocks and quest links are optional."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Task Title</label>
          <input
            autoFocus
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Solve 2 DSA array problems"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Date</label>
            <input
              type="date"
              required
              value={taskDate}
              onChange={(e) => setTaskDate(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Optional Time Block
            </label>
            <input
              type="text"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              placeholder="e.g., Morning, Evening"
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Start Time (optional, Calendar)
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              End Time (optional)
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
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
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Minutes</label>
            <input
              type="number"
              min={5}
              max={240}
              step={5}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Link to Quest (optional)
          </label>
          <select
            value={linkedQuestId}
            onChange={(e) => setLinkedQuestId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">None</option>
            {activeQuests.map((q) => (
              <option key={q.id} value={q.id}>
                [{q.questType === 'main' ? 'Main' : 'Side'}] {q.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context or sub-steps..."
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/5"
          >
            Cancel
          </button>
          <button type="submit" className="accent-btn rounded-xl px-5 py-2 text-xs">
            {initialTask ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
