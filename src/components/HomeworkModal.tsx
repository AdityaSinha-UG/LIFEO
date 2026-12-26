import React, { useEffect, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { Modal } from './ui/Primitives';
import { CalendarDatePicker } from './ui/CalendarDatePicker';
import { useLifeOS } from '../state/LifeOSContext';
import { DEFAULT_HOMEWORK_XP, HomeworkDifficulty, HomeworkItem } from '../types';
import { getHomeworkXpForDifficulty, suggestHomeworkSlots } from '../engine/timetableEngine';
import { addDays, toLocalDateString } from '../lib/date';

export function HomeworkModal({
  open,
  onClose,
  initialItem,
}: {
  open: boolean;
  onClose: () => void;
  initialItem?: HomeworkItem | null;
}) {
  const {
    profile,
    subjects,
    timetableActivities,
    addSubject,
    addHomework,
    updateHomework,
  } = useLifeOS();

  const hwXpCfg = profile.homeworkXpConfig ?? DEFAULT_HOMEWORK_XP;

  const [subjectId, setSubjectId] = useState('');
  const [addingNewSubject, setAddingNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(addDays(toLocalDateString(), 2));
  const [plannedWorkDate, setPlannedWorkDate] = useState('');
  const [plannedStartTime, setPlannedStartTime] = useState('');
  const [plannedEndTime, setPlannedEndTime] = useState('');
  const [difficulty, setDifficulty] = useState<HomeworkDifficulty>('medium');
  const [xpReward, setXpReward] = useState(hwXpCfg.medium);

  useEffect(() => {
    if (!open) return;
    setAddingNewSubject(false);
    setNewSubjectName('');
    if (initialItem) {
      setSubjectId(initialItem.subjectId);
      setTitle(initialItem.title);
      setDescription(initialItem.description);
      setDueDate(initialItem.dueDate);
      setPlannedWorkDate(initialItem.plannedWorkDate ?? '');
      setPlannedStartTime(initialItem.plannedStartTime ?? '');
      setPlannedEndTime(initialItem.plannedEndTime ?? '');
      setDifficulty(initialItem.difficulty);
      setXpReward(initialItem.xpReward);
    } else {
      setSubjectId(subjects[0]?.id ?? '');
      setTitle('');
      setDescription('');
      setDueDate(addDays(toLocalDateString(), 2));
      setPlannedWorkDate('');
      setPlannedStartTime('');
      setPlannedEndTime('');
      setDifficulty('medium');
      setXpReward(hwXpCfg.medium);
    }
  }, [open, initialItem, subjects, hwXpCfg.medium]);

  const handleDifficultyChange = (next: HomeworkDifficulty) => {
    setDifficulty(next);
    setXpReward(getHomeworkXpForDifficulty(next, hwXpCfg));
  };

  const handleCreateSubjectInline = async () => {
    if (!newSubjectName.trim()) return;
    const created = await addSubject(newSubjectName.trim());
    setSubjectId(created.id);
    setNewSubjectName('');
    setAddingNewSubject(false);
  };

  const slotDate = plannedWorkDate || toLocalDateString();
  const suggestedSlots = suggestHomeworkSlots({
    date: slotDate,
    activities: timetableActivities,
    wakeTime: profile.comprehensiveSurvey?.wakeTime,
    sleepTime: profile.comprehensiveSurvey?.sleepTime,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;

    let resolvedSubjectId = subjectId;
    if (!resolvedSubjectId) {
      if (newSubjectName.trim()) {
        const created = await addSubject(newSubjectName.trim());
        resolvedSubjectId = created.id;
      } else {
        const fallback = await addSubject('General');
        resolvedSubjectId = fallback.id;
      }
    }

    if (initialItem) {
      await updateHomework(initialItem.id, {
        subjectId: resolvedSubjectId,
        title: title.trim(),
        description: description.trim(),
        dueDate,
        plannedWorkDate: plannedWorkDate || null,
        plannedStartTime: plannedStartTime || null,
        plannedEndTime: plannedEndTime || null,
        difficulty,
        xpReward: Math.max(1, Math.min(10, Number(xpReward) || 2)),
      });
    } else {
      await addHomework({
        subjectId: resolvedSubjectId,
        title: title.trim(),
        description: description.trim(),
        dueDate,
        plannedWorkDate: plannedWorkDate || null,
        plannedStartTime: plannedStartTime || null,
        plannedEndTime: plannedEndTime || null,
        difficulty,
        xpReward: Math.max(1, Math.min(10, Number(xpReward) || 2)),
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialItem ? 'Edit Homework' : 'Add Homework'}
      subtitle="Pick a real calendar deadline. XP is awarded once you complete the assignment."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1 & 2. Subject selector + Add New Subject */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-300">Subject</label>
            <button
              type="button"
              onClick={() => setAddingNewSubject((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
            >
              <Plus className="h-3 w-3" />
              {addingNewSubject ? 'Choose existing' : 'Add New Subject'}
            </button>
          </div>
          {addingNewSubject || subjects.length === 0 ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="e.g., Data Structures & Algorithms"
                className="flex-1 rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
              />
              {subjects.length > 0 && (
                <button
                  type="button"
                  onClick={handleCreateSubjectInline}
                  className="accent-btn rounded-xl px-3 py-2 text-xs"
                >
                  Save
                </button>
              )}
            </div>
          ) : (
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 3. Homework Title */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">Homework Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complete linked list assignment"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        {/* 4. Description */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Description (optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Requirements, chapters, or submission link..."
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        {/* 5. Calendar-Based Due Date (REQUIRED — NO DURATION OPTIONS) */}
        <CalendarDatePicker
          value={dueDate}
          onChange={setDueDate}
          label="Due Date (required — must be completed on or before)"
        />

        {/* 6. Separate Optional Planned Working Date & Time */}
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Planned Working Slot <span className="text-slate-500">(optional &amp; separate from due date)</span>
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="date"
              value={plannedWorkDate}
              onChange={(e) => setPlannedWorkDate(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
            />
            <input
              type="time"
              value={plannedStartTime}
              onChange={(e) => setPlannedStartTime(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
            />
            <input
              type="time"
              value={plannedEndTime}
              onChange={(e) => setPlannedEndTime(e.target.value)}
              className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
            />
          </div>
          {suggestedSlots.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                Open slots:
              </span>
              {suggestedSlots.map((slot) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => {
                    setPlannedWorkDate(slotDate);
                    setPlannedStartTime(slot.startTime);
                    setPlannedEndTime(slot.endTime);
                  }}
                  className="font-mono-num rounded-md border border-white/10 bg-[#0B0E12] px-2 py-0.5 text-[10px] text-slate-300 hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                >
                  {slot.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 7 & 8. Difficulty & XP Reward (2–3 XP) */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Difficulty</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['easy', 'medium', 'hard'] as HomeworkDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDifficultyChange(d)}
                  className={`rounded-lg border py-2 text-xs font-medium capitalize transition ${
                    difficulty === d
                      ? 'accent-soft'
                      : 'border-white/10 bg-[#0B0E12] text-slate-400 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              XP Reward (on completion)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={xpReward}
              onChange={(e) => setXpReward(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button type="submit" className="accent-btn rounded-xl px-5 py-2 text-xs">
            {initialItem ? 'Save Homework' : 'Add Homework'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
