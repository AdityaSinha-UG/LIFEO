import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  CalendarClock,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import {
  EnergyLevel,
  FitnessLevel,
  StressLevel,
  UserSurvey,
  WeekdaySchedule,
} from '../types';
import {
  WEEKDAY_NAMES,
  buildPersonalizedPlanFromSurvey,
  createDefaultWeekdaySchedules,
  getFreeSlotsForWeekday,
} from '../engine/scheduleEngine';
import { PlayerAvatar } from './ui/Primitives';

const GOAL_OPTIONS = [
  'Learning & Academics',
  'Coding & DSA',
  'Language Learning',
  'Projects & Career',
  'Fitness & Movement',
  'Health & Recovery',
  'Better Sleep',
];

const HEALTH_CONCERN_OPTIONS = [
  'Low energy',
  'Irregular sleep',
  'High stress',
  'Inconsistent routine',
  'Long screen hours',
  'Sedentary weekdays',
];

const HABIT_OPTIONS = [
  'Hydration',
  'Daily reading',
  'Short walks',
  'Evening stretching',
  'Journaling',
  'Screen-free wind-down',
];

export function OnboardingView() {
  const { profile, applySurveyPlan, completeOnboarding } = useLifeOS();
  const [step, setStep] = useState(0);

  // Step 0: Basic profile
  const [username, setUsername] = useState(profile.username === 'Player One' ? '' : profile.username);
  const [ageGroup, setAgeGroup] = useState('');

  // Step 1: Optional body metrics, fitness level & goals
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>('light');
  const [personalGoals, setPersonalGoals] = useState<string[]>([
    'Learning & Academics',
    'Fitness & Movement',
  ]);

  // Step 2: Sleep, stress, energy, habits & optional medical/limitations
  const [typicalSleepHours, setTypicalSleepHours] = useState(7.5);
  const [stressLevel, setStressLevel] = useState<StressLevel>('moderate');
  const [baselineEnergy, setBaselineEnergy] = useState<EnergyLevel>('medium');
  const [healthConcerns, setHealthConcerns] = useState<string[]>([]);
  const [currentHabits, setCurrentHabits] = useState<string[]>(['Hydration']);
  const [medicalConditions, setMedicalConditions] = useState('');
  const [physicalLimitations, setPhysicalLimitations] = useState('');

  // Step 3: Schedule & per-weekday availability
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepTime, setSleepTime] = useState('23:00');
  const [preferredFocusWindow, setPreferredFocusWindow] =
    useState<UserSurvey['preferredFocusWindow']>('Evening');
  const [weekdaySchedules, setWeekdaySchedules] = useState<WeekdaySchedule[]>(
    createDefaultWeekdaySchedules
  );

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const updateWeekday = (idx: number, patch: Partial<WeekdaySchedule>) => {
    setWeekdaySchedules((prev) =>
      prev.map((d) => (d.dayOfWeek === idx ? { ...d, ...patch } : d))
    );
  };

  const buildSurvey = (): UserSurvey => ({
    ageGroup: ageGroup || undefined,
    heightCm: heightCm ? Number(heightCm) : null,
    weightKg: weightKg ? Number(weightKg) : null,
    fitnessLevel,
    personalGoals,
    healthConcerns,
    typicalSleepHours,
    stressLevel,
    baselineEnergy,
    currentHabits,
    medicalConditions: medicalConditions.trim(),
    physicalLimitations: physicalLimitations.trim(),
    wakeTime,
    sleepTime,
    preferredFocusWindow,
    weekdaySchedules,
    completedAt: new Date().toISOString(),
  });

  const surveyPreview = buildSurvey();
  const planPreview = buildPersonalizedPlanFromSurvey(surveyPreview);
  const todaySlots = getFreeSlotsForWeekday(surveyPreview, new Date().getDay());

  const handleLaunch = async () => {
    await applySurveyPlan(surveyPreview, planPreview, username.trim() || undefined);
  };

  const TOTAL_STEPS = 5;
  const stepLabels = ['Profile', 'Goals & Fitness', 'Lifestyle & Health', 'Schedule', 'Review Plan'];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090B0E] px-4 py-8">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PlayerAvatar
              src="./pfp.jpg"
              alt="LIFEO"
              size="lg"
              className="border-[var(--accent-border)]"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-white">LIFEO</h1>
              <p className="text-xs text-slate-400">
                Personalized setup survey • Local-first &amp; private
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={completeOnboarding}
            className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
          >
            Skip setup
          </button>
        </div>

        {/* Step Indicator */}
        <div className="mb-5 grid grid-cols-5 gap-2">
          {stepLabels.map((lbl, idx) => (
            <button
              key={lbl}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className="text-left"
            >
              <div
                className={`h-1.5 rounded-full transition ${
                  idx <= step ? 'bg-[var(--accent)]' : 'bg-white/[0.08]'
                }`}
              />
              <div
                className={`mt-1.5 hidden text-[10px] font-medium uppercase tracking-wider sm:block ${
                  idx === step ? 'text-[var(--accent)]' : 'text-slate-500'
                }`}
              >
                {lbl}
              </div>
            </button>
          ))}
        </div>

        {/* Card */}
        <div className="surface-card overflow-hidden rounded-3xl p-6 md:p-8">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step-0"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Welcome — let&apos;s personalize LIFEO
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    A quick 1-minute survey helps our local rule engine build a realistic routine around your actual life.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Your Name / Handle
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g., Aditya"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Age Group (optional)
                    </label>
                    <select
                      value={ageGroup}
                      onChange={(e) => setAgeGroup(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-4 py-2.5 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="">Prefer not to say</option>
                      <option value="Under 18">Under 18</option>
                      <option value="18-24">18–24</option>
                      <option value="25-34">25–34</option>
                      <option value="35+">35+</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-xs text-slate-400">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span>
                    All survey responses stay strictly on this device inside IndexedDB. Sensitive health fields are completely optional and LIFEO never diagnoses medical conditions.
                  </span>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Fitness Level &amp; Personal Goals
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Choose what you want to prioritize. Height and weight are optional and never treated as the primary measure of success.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">Height (cm, optional)</label>
                    <input
                      type="number"
                      min={100}
                      max={250}
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      placeholder="e.g., 172"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">Weight (kg, optional)</label>
                    <input
                      type="number"
                      min={25}
                      max={250}
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="e.g., 68"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">Current Fitness Level</label>
                    <select
                      value={fitnessLevel}
                      onChange={(e) => setFitnessLevel(e.target.value as FitnessLevel)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="light">Lightly active</option>
                      <option value="moderate">Moderately active</option>
                      <option value="active">Very active</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-300">
                    Select your focus areas
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {GOAL_OPTIONS.map((g) => {
                      const active = personalGoals.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => toggleItem(personalGoals, setPersonalGoals, g)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                            active
                              ? 'accent-soft'
                              : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          {active && <Check className="mr-1.5 inline h-3 w-3" />}
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Sleep, Energy &amp; Private Health Notes
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Helps keep your recommended workload realistic and safe. Optional fields stay private.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">
                      Typical Sleep ({typicalSleepHours}h)
                    </label>
                    <input
                      type="range"
                      min={4}
                      max={10}
                      step={0.5}
                      value={typicalSleepHours}
                      onChange={(e) => setTypicalSleepHours(Number(e.target.value))}
                      className="w-full accent-[#B5FF79]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">Stress Level</label>
                    <select
                      value={stressLevel}
                      onChange={(e) => setStressLevel(e.target.value as StressLevel)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="low">Low</option>
                      <option value="moderate">Moderate</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">Daily Energy</label>
                    <select
                      value={baselineEnergy}
                      onChange={(e) => setBaselineEnergy(e.target.value as EnergyLevel)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-slate-400">
                    Lifestyle concerns (optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {HEALTH_CONCERN_OPTIONS.map((c) => {
                      const active = healthConcerns.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleItem(healthConcerns, setHealthConcerns, c)}
                          className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                            active
                              ? 'accent-soft'
                              : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs text-slate-400">Current or desired habits</label>
                  <div className="flex flex-wrap gap-2">
                    {HABIT_OPTIONS.map((h) => {
                      const active = currentHabits.includes(h);
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => toggleItem(currentHabits, setCurrentHabits, h)}
                          className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                            active
                              ? 'accent-soft'
                              : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {h}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">
                      Physical limitations / injuries (optional)
                    </label>
                    <input
                      type="text"
                      value={physicalLimitations}
                      onChange={(e) => setPhysicalLimitations(e.target.value)}
                      placeholder="e.g., Recovering wrist injury"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">
                      Medical conditions (optional &amp; private)
                    </label>
                    <input
                      type="text"
                      value={medicalConditions}
                      onChange={(e) => setMedicalConditions(e.target.value)}
                      placeholder="Stored locally, never diagnosed"
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Schedule &amp; Weekday Availability
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Set different commitments for each weekday. LIFEO schedules around them automatically.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Wake-up Time</label>
                    <input
                      type="time"
                      value={wakeTime}
                      onChange={(e) => setWakeTime(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Target Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Preferred Focus Window</label>
                    <select
                      value={preferredFocusWindow}
                      onChange={(e) =>
                        setPreferredFocusWindow(e.target.value as UserSurvey['preferredFocusWindow'])
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Evening">Evening</option>
                      <option value="Flexible">Flexible</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {weekdaySchedules.map((d) => (
                    <div
                      key={d.dayOfWeek}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs"
                    >
                      <label className="flex w-20 cursor-pointer items-center gap-2 font-semibold text-slate-200">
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
                            className="w-32 rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1 text-xs text-slate-100"
                          />
                          <input
                            type="time"
                            value={d.busyStart}
                            onChange={(e) =>
                              updateWeekday(d.dayOfWeek, { busyStart: e.target.value })
                            }
                            className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-xs text-slate-100"
                          />
                          <span className="text-slate-500">to</span>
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
                        <span className="text-slate-500">Free day — flexible availability</span>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Rule Engine Preview
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-white">
                  Your Personalized Starting Routine
                </h2>
                <p className="text-xs text-slate-400">{planPreview.summary}</p>

                {planPreview.safetyNotes.length > 0 && (
                  <div className="space-y-1 rounded-xl border border-teal-500/25 bg-teal-500/10 p-3 text-xs text-teal-100">
                    {planPreview.safetyNotes.map((n) => (
                      <p key={n}>• {n}</p>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Today&apos;s Open Windows
                    </div>
                    {todaySlots.length === 0 ? (
                      <p className="text-xs text-slate-500">Flexible schedule</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-slate-200">
                        {todaySlots.map((s) => (
                          <li key={s.startTime} className="font-mono-num">
                            {s.period}: {s.startTime} – {s.endTime} ({s.durationMinutes}m)
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Starter Daily Checklist ({planPreview.starterTasks.length})
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-200">
                      {planPreview.starterTasks.map((t) => (
                        <li key={t.title} className="flex items-center justify-between gap-2">
                          <span className="truncate">{t.title}</span>
                          <span className="font-mono-num shrink-0 text-[10px] text-[var(--accent)]">
                            {t.startTime ? `${t.startTime}` : `${t.estimatedMinutes}m`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500">
                  Everything above can be edited, postponed, or deleted anytime in Home, My Calendar, and Quests.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer Navigation */}
          <div className="mt-8 flex items-center justify-between border-t border-white/[0.06] pt-5">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:bg-white/5 disabled:opacity-30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
              >
                Continue
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLaunch}
                className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
              >
                <Check className="h-3.5 w-3.5" />
                Apply Plan &amp; Enter LIFEO
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
