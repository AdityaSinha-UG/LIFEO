import React, { useState, useEffect } from 'react';
import { CalendarClock, Check } from 'lucide-react';
import { Modal } from './ui/Primitives';
import { useLifeOS } from '../state/LifeOSContext';
import { EnergyLevel, StressLevel, UserSurvey, WeekdaySchedule } from '../types';
import {
  WEEKDAY_NAMES,
  buildPersonalizedPlanFromSurvey,
  createDefaultWeekdaySchedules,
  getFreeSlotsForWeekday,
} from '../engine/scheduleEngine';

export function ScheduleAdjustModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { profile, applySurveyPlan } = useLifeOS();

  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [preferredFocusWindow, setPreferredFocusWindow] =
    useState<UserSurvey['preferredFocusWindow']>('Evening');
  const [baselineEnergy, setBaselineEnergy] = useState<EnergyLevel>('medium');
  const [stressLevel, setStressLevel] = useState<StressLevel>('moderate');
  const [weekdaySchedules, setWeekdaySchedules] = useState<WeekdaySchedule[]>(
    createDefaultWeekdaySchedules
  );

  useEffect(() => {
    if (!open) return;
    const s = profile.survey;
    setWakeTime(s?.wakeTime ?? '07:00');
    setSleepTime(s?.sleepTime ?? '23:00');
    setPreferredFocusWindow(s?.preferredFocusWindow ?? profile.preferredFocusWindow);
    setBaselineEnergy(s?.baselineEnergy ?? 'medium');
    setStressLevel(s?.stressLevel ?? 'moderate');
    setWeekdaySchedules(s?.weekdaySchedules ?? createDefaultWeekdaySchedules());
  }, [open, profile]);

  const updateWeekday = (idx: number, patch: Partial<WeekdaySchedule>) => {
    setWeekdaySchedules((prev) =>
      prev.map((d) => (d.dayOfWeek === idx ? { ...d, ...patch } : d))
    );
  };

  const nextSurvey: UserSurvey = {
    ...(profile.survey ?? {
      fitnessLevel: 'light',
      personalGoals: ['Learning & Academics', 'Fitness & Movement'],
      healthConcerns: [],
      typicalSleepHours: profile.sleepTargetHours,
      currentHabits: ['Hydration'],
      medicalConditions: '',
      physicalLimitations: profile.exerciseRestrictions,
    }),
    wakeTime,
    sleepTime,
    preferredFocusWindow,
    baselineEnergy,
    stressLevel,
    weekdaySchedules,
    completedAt: new Date().toISOString(),
  };

  const previewSlots = getFreeSlotsForWeekday(nextSurvey, new Date().getDay());

  const handleSave = async () => {
    const plan = buildPersonalizedPlanFromSurvey(nextSurvey);
    await applySurveyPlan(nextSurvey, plan);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule & Routine Studio"
      subtitle="Structured rule-based schedule editor — updates your weekday availability and regenerates conflict-free slots."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs text-slate-400">
            Wake-up
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-2.5 py-2 text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Sleep Target
            <input
              type="time"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-2.5 py-2 text-xs text-slate-100"
            />
          </label>
          <label className="text-xs text-slate-400">
            Focus Window
            <select
              value={preferredFocusWindow}
              onChange={(e) =>
                setPreferredFocusWindow(e.target.value as UserSurvey['preferredFocusWindow'])
              }
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-2.5 py-2 text-xs text-slate-100"
            >
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Evening">Evening</option>
              <option value="Flexible">Flexible</option>
            </select>
          </label>
          <label className="text-xs text-slate-400">
            Energy Level
            <select
              value={baselineEnergy}
              onChange={(e) => setBaselineEnergy(e.target.value as EnergyLevel)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-2.5 py-2 text-xs text-slate-100"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Weekday Commitments
          </div>
          <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1">
            {weekdaySchedules.map((d) => (
              <div
                key={d.dayOfWeek}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs"
              >
                <label className="flex w-16 cursor-pointer items-center gap-1.5 font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={d.hasCommitment}
                    onChange={(e) =>
                      updateWeekday(d.dayOfWeek, { hasCommitment: e.target.checked })
                    }
                    className="accent-[#B5FF79]"
                  />
                  {WEEKDAY_NAMES[d.dayOfWeek]}
                </label>
                {d.hasCommitment ? (
                  <>
                    <input
                      type="text"
                      value={d.commitmentLabel}
                      onChange={(e) =>
                        updateWeekday(d.dayOfWeek, { commitmentLabel: e.target.value })
                      }
                      className="w-32 rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-xs text-slate-100"
                    />
                    <input
                      type="time"
                      value={d.busyStart}
                      onChange={(e) =>
                        updateWeekday(d.dayOfWeek, { busyStart: e.target.value })
                      }
                      className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-xs text-slate-100"
                    />
                    <span className="text-slate-500">–</span>
                    <input
                      type="time"
                      value={d.busyEnd}
                      onChange={(e) =>
                        updateWeekday(d.dayOfWeek, { busyEnd: e.target.value })
                      }
                      className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-xs text-slate-100"
                    />
                  </>
                ) : (
                  <span className="text-slate-500">Free day</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0B0E12] p-3 text-xs">
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--accent)]">
            <CalendarClock className="h-3.5 w-3.5" />
            Today&apos;s Open Windows
          </div>
          {previewSlots.length === 0 ? (
            <span className="text-slate-500">No open blocks calculated</span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {previewSlots.map((s) => (
                <span
                  key={s.startTime}
                  className="font-mono-num rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-200"
                >
                  {s.period}: {s.startTime}–{s.endTime}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            Update Schedule &amp; Adapt Plan
          </button>
        </div>
      </div>
    </Modal>
  );
}
