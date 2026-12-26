import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Save,
  Plus,
  Trash2,
  ShieldCheck,
  Lock,
  CalendarClock,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { ComprehensiveSurvey, LearningSkillConfig } from '../types';
import {
  createDefaultComprehensiveSurvey,
  generateWeeklyTimetableFromSurvey,
} from '../engine/timetableEngine';
import { WEEKDAY_NAMES } from '../engine/scheduleEngine';
import { generateId } from '../lib/validation';
import { PlayerAvatar } from './ui/Primitives';

const SECTION_TITLES = [
  'Personal Profile',
  'Daily Lifestyle',
  'Sleep & Recovery',
  'Physical Activity & Fitness',
  'Food & Eating Habits',
  'Health & Wellbeing',
  'Stress, Focus & Productivity',
  'Education & College',
  'Learning & Skills',
  'Personal Development & Hobbies',
  'Goals & Aspirations',
  'Weekly Availability & Review',
];

const QUICK_SKILLS = [
  'Programming / Python',
  'DSA Practice',
  'Japanese',
  'Mathematics',
  'Communication',
  'Reading',
  'Creative Skills',
];

const HOBBY_OPTIONS = ['Music', 'Drawing', 'Gaming', 'Photography', 'Writing', 'Chess', 'Sports'];
const RECOVERY_OPTIONS = ['Light stretching', 'Evening walk', 'Breathing exercises', 'Power nap', 'Quiet music'];
const MOVEMENT_OPTIONS = ['Walking', 'Jogging', 'Home mobility', 'Gym', 'Yoga', 'Cycling', 'Sports'];
const CONCERN_OPTIONS = ['Low energy', 'Irregular sleep', 'High stress', 'Long screen hours', 'Inconsistent meals', 'Sedentary weekdays'];
const DISTRACTION_OPTIONS = ['Social media', 'Notifications', 'Fatigue', 'Unclear tasks', 'Context switching'];

export function OnboardingView() {
  const {
    profile,
    saveSurveyDraft,
    applyComprehensiveSurvey,
    completeOnboarding,
  } = useLifeOS();

  const existing = profile.comprehensiveSurvey;
  const [step, setStep] = useState<number>(existing?.draftStep ?? 0);
  const [username, setUsername] = useState<string>(
    profile.username === 'Player One' ? '' : profile.username
  );
  const [survey, setSurvey] = useState<ComprehensiveSurvey>(
    () => existing ?? createDefaultComprehensiveSurvey()
  );
  const [subjectInput, setSubjectInput] = useState('');
  const [subjectList, setSubjectList] = useState<string[]>([]);
  const [customSkillInput, setCustomSkillInput] = useState('');

  const update = (patch: Partial<ComprehensiveSurvey>) =>
    setSurvey((prev) => ({ ...prev, ...patch }));

  const updateEdu = (patch: Partial<ComprehensiveSurvey['education']>) =>
    setSurvey((prev) => ({ ...prev, education: { ...prev.education, ...patch } }));

  const toggleStr = (arr: string[], val: string): string[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const toggleNum = (arr: number[], val: number): number[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val].sort((a, b) => a - b);

  const addSubjectName = () => {
    const trimmed = subjectInput.trim();
    if (!trimmed) return;
    if (!subjectList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSubjectList((prev) => [...prev, trimmed]);
    }
    setSubjectInput('');
  };

  const addSkill = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || survey.learningSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      return;
    }
    const next: LearningSkillConfig = {
      id: generateId('skill'),
      name: trimmed,
      level: 'beginner',
      objective: '',
      frequencyPerWeek: 5,
      preferredDays: [1, 2, 3, 4, 5],
      preferredTimeSlot: 'Evening',
      sessionMinutes: 40,
    };
    update({ learningSkills: [...survey.learningSkills, next] });
  };

  const updateSkill = (id: string, patch: Partial<LearningSkillConfig>) => {
    update({
      learningSkills: survey.learningSkills.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeSkill = (id: string) => {
    update({ learningSkills: survey.learningSkills.filter((s) => s.id !== id) });
  };

  const handleSaveDraft = async () => {
    await saveSurveyDraft({ ...survey, draftStep: step });
  };

  const previewTimetable = generateWeeklyTimetableFromSurvey(survey);

  const handleSubmit = async () => {
    await applyComprehensiveSurvey(
      { ...survey, draftStep: 11, submitted: true },
      username.trim() || undefined,
      previewTimetable,
      subjectList
    );
  };

  const pct = Math.round(((step + 1) / SECTION_TITLES.length) * 100);

  return (
    <div className="min-h-screen bg-[#090B0E] px-4 py-7">
      <div className="mx-auto w-full max-w-3xl">
        {/* Top Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PlayerAvatar src="./pfp.jpg" alt="LIFEO" size="lg" className="border-[var(--accent-border)]" />
            <div>
              <h1 className="font-display text-2xl font-bold text-white">LIFEO Setup Survey</h1>
              <p className="text-xs text-slate-400">
                Section {step + 1} of {SECTION_TITLES.length}:{' '}
                <span className="font-medium text-[var(--accent)]">{SECTION_TITLES[step]}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-200 hover:border-[var(--accent-border)]"
            >
              <Save className="h-3.5 w-3.5" />
              Save &amp; Resume
            </button>
            <button
              type="button"
              onClick={completeOnboarding}
              className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-400 hover:text-white"
            >
              Skip
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Step Card */}
        <div className="surface-card rounded-3xl p-6 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.16 }}
              className="space-y-5"
            >
              {step === 0 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">1. Personal Profile</h2>
                  <p className="text-xs text-slate-400">
                    Original lifestyle questions informed by public health frameworks (WHO-5, PSS, CDC, Healthy Lifestyle Toolkit, USDA MyPlate) — never diagnoses.
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-xs text-slate-300">
                      Name / Handle
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="e.g., Aditya"
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
                      />
                    </label>
                    <label className="block text-xs text-slate-300">
                      Age Group (optional)
                      <select
                        value={survey.ageGroup ?? ''}
                        onChange={(e) => update({ ageGroup: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
                      >
                        <option value="">Prefer not to say</option>
                        <option value="Under 18">Under 18</option>
                        <option value="18-24">18–24</option>
                        <option value="25-34">25–34</option>
                        <option value="35+">35+</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-xs text-slate-300">
                    Primary Role
                    <input
                      type="text"
                      value={survey.occupation ?? ''}
                      onChange={(e) => update({ occupation: e.target.value })}
                      placeholder="e.g., Engineering Student, Developer"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
                    />
                  </label>
                </>
              )}

              {step === 1 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">2. Daily Lifestyle</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="text-xs text-slate-300">
                      Day Pace
                      <select
                        value={survey.lifestylePace}
                        onChange={(e) => update({ lifestylePace: e.target.value as ComprehensiveSurvey['lifestylePace'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="calm">Calm &amp; spacious</option>
                        <option value="balanced">Balanced</option>
                        <option value="busy">Busy / packed</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Morning Routine
                      <select
                        value={survey.morningRoutinePreference}
                        onChange={(e) => update({ morningRoutinePreference: e.target.value as ComprehensiveSurvey['morningRoutinePreference'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="quick">Quick (20 min)</option>
                        <option value="standard">Standard (30 min)</option>
                        <option value="slow">Unrushed (45 min)</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Screen Time Habit
                      <select
                        value={survey.screenTimeHabit}
                        onChange={(e) => update({ screenTimeHabit: e.target.value as ComprehensiveSurvey['screenTimeHabit'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="high">High</option>
                      </select>
                    </label>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">3. Sleep &amp; Recovery</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="text-xs text-slate-300">
                      Wake-up Time
                      <input
                        type="time"
                        value={survey.wakeTime}
                        onChange={(e) => update({ wakeTime: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      />
                    </label>
                    <label className="text-xs text-slate-300">
                      Target Sleep Time
                      <input
                        type="time"
                        value={survey.sleepTime}
                        onChange={(e) => update({ sleepTime: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      />
                    </label>
                    <label className="text-xs text-slate-300">
                      Typical Sleep ({survey.typicalSleepHours} hrs)
                      <input
                        type="range"
                        min={4}
                        max={10}
                        step={0.5}
                        value={survey.typicalSleepHours}
                        onChange={(e) => update({ typicalSleepHours: Number(e.target.value) })}
                        className="mt-3 w-full accent-[#B5FF79]"
                      />
                    </label>
                  </div>
                  <div>
                    <div className="mb-2 text-xs text-slate-400">Preferred recovery activities</div>
                    <div className="flex flex-wrap gap-2">
                      {RECOVERY_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => update({ recoveryActivities: toggleStr(survey.recoveryActivities, opt) })}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            survey.recoveryActivities.includes(opt)
                              ? 'accent-soft'
                              : 'border-white/10 text-slate-400'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">4. Physical Activity &amp; Fitness</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="text-xs text-slate-400">
                      Height (cm, optional)
                      <input
                        type="number"
                        value={survey.heightCm ?? ''}
                        onChange={(e) => update({ heightCm: e.target.value ? Number(e.target.value) : null })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      />
                    </label>
                    <label className="text-xs text-slate-400">
                      Weight (kg, optional)
                      <input
                        type="number"
                        value={survey.weightKg ?? ''}
                        onChange={(e) => update({ weightKg: e.target.value ? Number(e.target.value) : null })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      />
                    </label>
                    <label className="text-xs text-slate-400">
                      Current Level
                      <select
                        value={survey.fitnessLevel}
                        onChange={(e) => update({ fitnessLevel: e.target.value as ComprehensiveSurvey['fitnessLevel'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="light">Lightly active</option>
                        <option value="moderate">Moderate</option>
                        <option value="active">Active</option>
                      </select>
                    </label>
                  </div>
                  <div>
                    <div className="mb-2 text-xs text-slate-400">Preferred movement types</div>
                    <div className="flex flex-wrap gap-2">
                      {MOVEMENT_OPTIONS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => update({ movementPreferences: toggleStr(survey.movementPreferences, m) })}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            survey.movementPreferences.includes(m) ? 'accent-soft' : 'border-white/10 text-slate-400'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">5. Food Preferences &amp; Eating Habits</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="text-xs text-slate-300">
                      Eating Preference
                      <select
                        value={survey.dietPreference}
                        onChange={(e) => update({ dietPreference: e.target.value as ComprehensiveSurvey['dietPreference'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="balanced">Balanced</option>
                        <option value="vegetarian">Vegetarian</option>
                        <option value="eggetarian">Eggetarian</option>
                        <option value="vegan">Vegan</option>
                        <option value="high_protein">High Protein</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Meal Regularity
                      <select
                        value={survey.mealRegularity}
                        onChange={(e) => update({ mealRegularity: e.target.value as ComprehensiveSurvey['mealRegularity'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="regular">Mostly regular</option>
                        <option value="sometimes_skipped">Sometimes skipped</option>
                        <option value="irregular">Irregular</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Hydration Habit
                      <select
                        value={survey.hydrationHabit}
                        onChange={(e) => update({ hydrationHabit: e.target.value as ComprehensiveSurvey['hydrationHabit'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="consistent">Consistent</option>
                        <option value="needs_reminders">Needs reminders</option>
                        <option value="low">Low</option>
                      </select>
                    </label>
                  </div>
                </>
              )}

              {step === 5 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">6. General Health &amp; Wellbeing (Private &amp; Optional)</h2>
                  <div className="flex items-start gap-2 rounded-xl border border-teal-500/25 bg-teal-500/10 p-3 text-xs text-teal-100">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>Optional &amp; stored strictly locally. LIFEO never diagnoses conditions or prescribes medical treatment.</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CONCERN_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => update({ healthConcerns: toggleStr(survey.healthConcerns, c) })}
                        className={`rounded-lg border px-3 py-1.5 text-xs ${
                          survey.healthConcerns.includes(c) ? 'accent-soft' : 'border-white/10 text-slate-400'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="text-xs text-slate-400">
                      Physical limitations / injuries (optional)
                      <input
                        type="text"
                        value={survey.physicalLimitations}
                        onChange={(e) => update({ physicalLimitations: e.target.value })}
                        placeholder="e.g., Recovering wrist injury"
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100"
                      />
                    </label>
                    <label className="text-xs text-slate-400">
                      Medical conditions (optional)
                      <input
                        type="text"
                        value={survey.medicalConditions}
                        onChange={(e) => update({ medicalConditions: e.target.value })}
                        placeholder="Kept private on device"
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-100"
                      />
                    </label>
                  </div>
                </>
              )}

              {step === 6 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">7. Stress, Focus &amp; Productivity</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="text-xs text-slate-300">
                      Current Stress
                      <select
                        value={survey.stressLevel}
                        onChange={(e) => update({ stressLevel: e.target.value as ComprehensiveSurvey['stressLevel'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="low">Low</option>
                        <option value="moderate">Moderate</option>
                        <option value="high">High</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Daily Energy
                      <select
                        value={survey.baselineEnergy}
                        onChange={(e) => update({ baselineEnergy: e.target.value as ComprehensiveSurvey['baselineEnergy'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </label>
                    <label className="text-xs text-slate-300">
                      Focus Block Style
                      <select
                        value={survey.focusStyle}
                        onChange={(e) => update({ focusStyle: e.target.value as ComprehensiveSurvey['focusStyle'] })}
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
                      >
                        <option value="short_blocks">Short (20–25m)</option>
                        <option value="standard_blocks">Standard (35–45m)</option>
                        <option value="deep_sessions">Deep (60m+)</option>
                      </select>
                    </label>
                  </div>
                  <div>
                    <div className="mb-2 text-xs text-slate-400">Common distractions</div>
                    <div className="flex flex-wrap gap-2">
                      {DISTRACTION_OPTIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => update({ distractionTriggers: toggleStr(survey.distractionTriggers, d) })}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            survey.distractionTriggers.includes(d) ? 'accent-soft' : 'border-white/10 text-slate-400'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 7 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">8. Education &amp; College Profile</h2>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={survey.education.isStudent}
                      onChange={(e) => updateEdu({ isStudent: e.target.checked })}
                      className="h-4 w-4 accent-[#B5FF79]"
                    />
                    I am currently a student (uncheck to skip)
                  </label>

                  {survey.education.isStudent && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={survey.education.institutionName}
                          onChange={(e) => updateEdu({ institutionName: e.target.value })}
                          placeholder="College / Institution name"
                          className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100"
                        />
                        <input
                          type="text"
                          value={survey.education.courseDegree}
                          onChange={(e) => updateEdu({ courseDegree: e.target.value })}
                          placeholder="Course / Degree (e.g., B.Tech CSE)"
                          className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100"
                        />
                        <input
                          type="text"
                          value={survey.education.department}
                          onChange={(e) => updateEdu({ department: e.target.value })}
                          placeholder="Department"
                          className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={survey.education.academicYear}
                            onChange={(e) => updateEdu({ academicYear: e.target.value })}
                            placeholder="Year (e.g., 2nd)"
                            className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={survey.education.semester}
                            onChange={(e) => updateEdu({ semester: e.target.value })}
                            placeholder="Sem (e.g., 4th)"
                            className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 text-xs text-slate-400">College Days</div>
                        <div className="flex flex-wrap gap-1.5">
                          {WEEKDAY_NAMES.map((name, idx) => (
                            <button
                              key={name}
                              type="button"
                              onClick={() => updateEdu({ collegeDays: toggleNum(survey.education.collegeDays, idx) })}
                              className={`rounded-lg border px-3 py-1 text-xs ${
                                survey.education.collegeDays.includes(idx)
                                  ? 'accent-soft'
                                  : 'border-white/10 text-slate-400'
                              }`}
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <label className="text-[11px] text-slate-400">
                          Lecture Start
                          <input
                            type="time"
                            value={survey.education.lectureStart}
                            onChange={(e) => updateEdu({ lectureStart: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1.5 text-xs text-slate-100"
                          />
                        </label>
                        <label className="text-[11px] text-slate-400">
                          Lecture End
                          <input
                            type="time"
                            value={survey.education.lectureEnd}
                            onChange={(e) => updateEdu({ lectureEnd: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1.5 text-xs text-slate-100"
                          />
                        </label>
                        <label className="text-[11px] text-slate-400">
                          Lunch Break
                          <input
                            type="time"
                            value={survey.education.lunchBreakTime}
                            onChange={(e) => updateEdu({ lunchBreakTime: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1.5 text-xs text-slate-100"
                          />
                        </label>
                        <label className="text-[11px] text-slate-400">
                          Travel (min/way)
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={survey.education.travelMinutesEachWay}
                            onChange={(e) => updateEdu({ travelMinutesEachWay: Number(e.target.value) })}
                            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1.5 text-xs text-slate-100"
                          />
                        </label>
                      </div>

                      <div>
                        <div className="mb-1.5 text-xs text-slate-400">
                          Subjects (available in Homework &amp; Daily Checklist)
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={subjectInput}
                            onChange={(e) => setSubjectInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addSubjectName();
                              }
                            }}
                            placeholder="e.g., Data Structures & Algorithms"
                            className="flex-1 rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={addSubjectName}
                            className="accent-btn inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        </div>
                        {subjectList.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {subjectList.map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2.5 py-1 text-xs text-[var(--accent)]"
                              >
                                {s}
                                <button
                                  type="button"
                                  onClick={() => setSubjectList((prev) => prev.filter((x) => x !== s))}
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {step === 8 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">9. Learning &amp; Skill Development</h2>
                  <p className="text-xs text-slate-400">
                    Add skills you want scheduled into your weekly timetable. Configure experience, frequency, and preferred slot.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SKILLS.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => addSkill(sk)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-slate-300 hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                      >
                        + {sk}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customSkillInput}
                      onChange={(e) => setCustomSkillInput(e.target.value)}
                      placeholder="Custom skill..."
                      className="flex-1 rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        addSkill(customSkillInput);
                        setCustomSkillInput('');
                      }}
                      className="accent-btn rounded-xl px-3.5 py-2 text-xs"
                    >
                      Add
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                    {survey.learningSkills.map((sk) => (
                      <div key={sk.id} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">{sk.name}</span>
                          <button
                            type="button"
                            onClick={() => removeSkill(sk.id)}
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <select
                            value={sk.level}
                            onChange={(e) => updateSkill(sk.id, { level: e.target.value as LearningSkillConfig['level'] })}
                            className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-[11px] text-slate-100"
                          >
                            <option value="beginner">Beginner</option>
                            <option value="intermediate">Intermediate</option>
                            <option value="advanced">Advanced</option>
                          </select>
                          <select
                            value={sk.preferredTimeSlot}
                            onChange={(e) => updateSkill(sk.id, { preferredTimeSlot: e.target.value as LearningSkillConfig['preferredTimeSlot'] })}
                            className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-[11px] text-slate-100"
                          >
                            <option value="Morning">Morning</option>
                            <option value="Afternoon">Afternoon</option>
                            <option value="Evening">Evening</option>
                            <option value="Night">Night</option>
                          </select>
                          <input
                            type="number"
                            min={15}
                            max={90}
                            step={5}
                            value={sk.sessionMinutes}
                            onChange={(e) => updateSkill(sk.id, { sessionMinutes: Number(e.target.value) })}
                            className="rounded-lg border border-white/10 bg-[#0B0E12] px-2 py-1 text-[11px] text-slate-100"
                            title="Minutes per session"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {step === 9 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">10. Personal Development &amp; Hobbies</h2>
                  <div className="flex flex-wrap gap-2">
                    {HOBBY_OPTIONS.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => update({ hobbies: toggleStr(survey.hobbies, h) })}
                        className={`rounded-lg border px-3 py-1.5 text-xs ${
                          survey.hobbies.includes(h) ? 'accent-soft' : 'border-white/10 text-slate-400'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                    <input
                      type="checkbox"
                      checked={survey.includeDailyReflection}
                      onChange={(e) => update({ includeDailyReflection: e.target.checked })}
                      className="h-4 w-4 accent-[#B5FF79]"
                    />
                    Include a short evening reflection block in my daily timetable
                  </label>
                </>
              )}

              {step === 10 && (
                <>
                  <h2 className="font-display text-xl font-bold text-white">11. Goals &amp; Future Aspirations</h2>
                  <p className="text-xs text-slate-400">
                    Goals stay separate from your Daily Checklist in the Quests section.
                  </p>
                  <label className="block text-xs text-slate-300">
                    Short-term focus (next 1–3 months)
                    <input
                      type="text"
                      value={survey.shortTermAspiration}
                      onChange={(e) => update({ shortTermAspiration: e.target.value })}
                      placeholder="e.g., Stay consistent with lectures & daily practice"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
                    />
                  </label>
                  <label className="block text-xs text-slate-300">
                    Long-term aspiration (6–12+ months)
                    <input
                      type="text"
                      value={survey.longTermAspiration}
                      onChange={(e) => update({ longTermAspiration: e.target.value })}
                      placeholder="e.g., Clear JLPT N5 and land a great internship"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100"
                    />
                  </label>
                </>
              )}

              {step === 11 && (
                <>
                  <div className="flex items-center gap-2 text-[var(--accent)]">
                    <CalendarClock className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      Generated Weekly Timetable Preview
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">12. Review &amp; Launch</h2>
                  <p className="text-xs text-slate-400">
                    Fixed commitments are separated from actionable activities with zero overlapping slots. You can edit any activity afterward.
                  </p>

                  <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                    {previewTimetable.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-num shrink-0 font-semibold text-[var(--accent)]">
                            {act.startTime}–{act.endTime}
                          </span>
                          <span className="truncate text-slate-100">{act.title}</span>
                          {act.kind === 'fixed' && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] uppercase text-indigo-300">
                              <Lock className="h-2.5 w-2.5" /> Fixed
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono-num text-[10px] text-slate-400">
                          {act.kind === 'fixed' ? 'Commitment' : `+${act.xpReward} XP`}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Navigation */}
          <div className="mt-7 flex items-center justify-between border-t border-white/[0.06] pt-5">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {step < SECTION_TITLES.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(SECTION_TITLES.length - 1, s + 1))}
                className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
              >
                Next Section
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
              >
                <Check className="h-3.5 w-3.5" />
                Approve Timetable &amp; Launch LIFEO
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
