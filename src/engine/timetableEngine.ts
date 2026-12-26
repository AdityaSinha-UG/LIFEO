import {
  ComprehensiveSurvey,
  DEFAULT_HOMEWORK_XP,
  HomeworkDifficulty,
  HomeworkXpConfig,
  TimetableActivity,
  TaskCategory,
} from '../types';
import { createDefaultWeekdaySchedules, minutesToTime, timeToMinutes } from './scheduleEngine';
import { generateId } from '../lib/validation';
import { parseLocalDate } from '../lib/date';

export const SUBJECT_COLORS = [
  '#B5FF79',
  '#38BDF8',
  '#A78BFA',
  '#FBBF24',
  '#34D399',
  '#FB7185',
  '#60A5FA',
  '#F97316',
];

export function createDefaultComprehensiveSurvey(): ComprehensiveSurvey {
  return {
    ageGroup: '',
    occupation: 'Student',
    lifestylePace: 'balanced',
    morningRoutinePreference: 'standard',
    screenTimeHabit: 'moderate',
    wakeTime: '06:30',
    sleepTime: '22:30',
    typicalSleepHours: 7.5,
    sleepQualityFeel: 'mixed',
    recoveryActivities: ['Light stretching'],
    heightCm: null,
    weightKg: null,
    fitnessLevel: 'light',
    movementPreferences: ['Walking'],
    dietPreference: 'balanced',
    mealRegularity: 'regular',
    hydrationHabit: 'needs_reminders',
    healthConcerns: [],
    medicalConditions: '',
    physicalLimitations: '',
    stressLevel: 'moderate',
    baselineEnergy: 'medium',
    focusStyle: 'standard_blocks',
    distractionTriggers: [],
    education: {
      isStudent: true,
      institutionName: '',
      courseDegree: '',
      department: '',
      academicYear: '',
      semester: '',
      collegeDays: [1, 2, 3, 4, 5],
      lectureStart: '09:00',
      lectureEnd: '17:00',
      lunchBreakTime: '13:00',
      travelMinutesEachWay: 25,
      examPreference: 'steady_review',
      assignmentPreference: 'split_across_days',
    },
    learningSkills: [],
    hobbies: [],
    includeDailyReflection: true,
    personalGoals: ['Build consistent daily routine'],
    shortTermAspiration: '',
    longTermAspiration: '',
    preferredFocusWindow: 'Evening',
    weekdaySchedules: createDefaultWeekdaySchedules(),
    reminderPreference: 'gentle',
    draftStep: 0,
    submitted: false,
    updatedAt: new Date().toISOString(),
  };
}

export function getHomeworkXpForDifficulty(
  difficulty: HomeworkDifficulty,
  config: HomeworkXpConfig = DEFAULT_HOMEWORK_XP
): number {
  return Math.max(1, Math.round(config[difficulty] ?? DEFAULT_HOMEWORK_XP[difficulty]));
}

interface OccupiedRange {
  start: number;
  end: number;
}

function isRangeFree(ranges: OccupiedRange[], start: number, end: number): boolean {
  return !ranges.some((r) => start < r.end && end > r.start);
}

function findNextFreeSlot(
  ranges: OccupiedRange[],
  preferredStart: number,
  duration: number,
  latestEnd: number
): { start: number; end: number } | null {
  let cursor = preferredStart;
  while (cursor + duration <= latestEnd) {
    if (isRangeFree(ranges, cursor, cursor + duration)) {
      return { start: cursor, end: cursor + duration };
    }
    // Advance past the blocking range
    const blocker = ranges.find((r) => cursor < r.end && cursor + duration > r.start);
    cursor = blocker ? blocker.end + 5 : cursor + 15;
  }
  return null;
}

function inferSkillCategory(name: string): TaskCategory {
  const s = name.toLowerCase();
  if (/(read|book|journal|hobby|music|art|draw|design|creative)/.test(s)) return 'Personal';
  if (/(gym|run|yoga|workout|walk|sport|swim)/.test(s)) return 'Health';
  if (/(project|app|web|github|portfolio|dev)/.test(s)) return 'Projects';
  return 'Learning';
}

/**
 * Generates a realistic, non-conflicting weekly timetable from the 12-section survey.
 * Separates FIXED commitments (college/travel/work) from ACTIONABLE activities.
 * Never forces activities into occupied slots.
 */
export function generateWeeklyTimetableFromSurvey(
  survey: ComprehensiveSurvey
): TimetableActivity[] {
  const now = new Date().toISOString();
  const activities: TimetableActivity[] = [];
  const wake = timeToMinutes(survey.wakeTime) ?? 6 * 60 + 30;
  const sleepRaw = timeToMinutes(survey.sleepTime) ?? 22 * 60 + 30;
  const sleep = sleepRaw > wake ? sleepRaw : 22 * 60 + 30;

  // Track occupied slots per weekday (0..6) to guarantee zero conflicts
  const occupiedByDay: Record<number, OccupiedRange[]> = {
    0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
  };

  const reserve = (days: number[], start: number, end: number) => {
    for (const d of days) {
      occupiedByDay[d]?.push({ start, end });
    }
  };

  const pushActivity = (
    item: Omit<TimetableActivity, 'id' | 'completedDates' | 'xpAwardedDates' | 'active' | 'createdAt' | 'updatedAt'>
  ) => {
    const start = timeToMinutes(item.startTime);
    const end = timeToMinutes(item.endTime);
    if (start === null || end === null || end <= start) return;
    activities.push({
      ...item,
      id: generateId('act'),
      completedDates: [],
      xpAwardedDates: [],
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    reserve(item.daysOfWeek, start, end);
  };

  // 1. Morning routine (right after wake-up)
  const morningMins =
    survey.morningRoutinePreference === 'quick'
      ? 20
      : survey.morningRoutinePreference === 'slow'
      ? 45
      : 30;
  pushActivity({
    title: 'Morning routine',
    kind: 'actionable',
    category: 'Personal',
    startTime: minutesToTime(wake),
    endTime: minutesToTime(wake + morningMins),
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    xpReward: 1,
    reminderEnabled: survey.reminderPreference !== 'off',
    notes: 'Hydrate, freshen up, and start the day steadily.',
    subjectId: null,
  });

  // 2. Fixed commitments: College / Work + optional travel
  if (survey.education.isStudent && survey.education.collegeDays.length > 0) {
    const colStart = timeToMinutes(survey.education.lectureStart) ?? 9 * 60;
    const colEnd = timeToMinutes(survey.education.lectureEnd) ?? 17 * 60;
    const travel = Math.max(0, Math.min(90, survey.education.travelMinutesEachWay || 0));

    if (travel > 0 && colStart - travel >= wake + morningMins) {
      pushActivity({
        title: 'Commute to college',
        kind: 'fixed',
        category: 'College',
        startTime: minutesToTime(colStart - travel),
        endTime: minutesToTime(colStart),
        daysOfWeek: survey.education.collegeDays,
        xpReward: 0,
        reminderEnabled: false,
        notes: 'Fixed travel commitment.',
        subjectId: null,
      });
    }

    pushActivity({
      title: survey.education.institutionName
        ? `College — ${survey.education.institutionName}`
        : 'College lectures',
      kind: 'fixed',
      category: 'College',
      startTime: minutesToTime(colStart),
      endTime: minutesToTime(colEnd),
      daysOfWeek: survey.education.collegeDays,
      xpReward: 0,
      reminderEnabled: false,
      notes: 'Fixed academic commitment.',
      subjectId: null,
    });

    if (travel > 0 && colEnd + travel <= sleep) {
      pushActivity({
        title: 'Commute home',
        kind: 'fixed',
        category: 'College',
        startTime: minutesToTime(colEnd),
        endTime: minutesToTime(colEnd + travel),
        daysOfWeek: survey.education.collegeDays,
        xpReward: 0,
        reminderEnabled: false,
        notes: 'Fixed return commute.',
        subjectId: null,
      });
    }
  } else {
    // Non-student weekday schedules
    for (const wd of survey.weekdaySchedules) {
      if (!wd.hasCommitment) continue;
      const bs = timeToMinutes(wd.busyStart);
      const be = timeToMinutes(wd.busyEnd);
      if (bs !== null && be !== null && be > bs) {
        pushActivity({
          title: wd.commitmentLabel || 'Work / Commitment',
          kind: 'fixed',
          category: 'Personal',
          startTime: minutesToTime(bs),
          endTime: minutesToTime(be),
          daysOfWeek: [wd.dayOfWeek],
          xpReward: 0,
          reminderEnabled: false,
          notes: 'Fixed weekday commitment.',
          subjectId: null,
        });
      }
    }
  }

  // 3. Gentle Movement / Exercise (respecting physical limitations & stress/energy)
  const hasLimit = survey.physicalLimitations.trim().length > 0;
  const exDuration =
    hasLimit || survey.fitnessLevel === 'beginner' || survey.baselineEnergy === 'low'
      ? 20
      : survey.fitnessLevel === 'active'
      ? 40
      : 30;
  const exLabel = hasLimit
    ? 'Gentle mobility & comfort walk'
    : survey.movementPreferences[0]
    ? `${survey.movementPreferences[0]} session`
    : 'Exercise & movement';

  const exSlot = findNextFreeSlot(
    occupiedByDay[1],
    wake + morningMins,
    exDuration,
    sleep - 60
  );
  if (exSlot) {
    pushActivity({
      title: exLabel,
      kind: 'actionable',
      category: hasLimit ? 'Recovery' : 'Health',
      startTime: minutesToTime(exSlot.start),
      endTime: minutesToTime(exSlot.end),
      daysOfWeek: [1, 2, 3, 4, 5, 6],
      xpReward: 1,
      reminderEnabled: survey.reminderPreference === 'active',
      notes: hasLimit
        ? `Keep comfortable & safe around: ${survey.physicalLimitations.trim()}.`
        : 'Sustainable daily movement.',
      subjectId: null,
    });
  }

  // 4. Lunch break (on free days or as an actionable reminder)
  const lunchMin = timeToMinutes(survey.education.lunchBreakTime) ?? 13 * 60;
  const nonCollegeDays = [0, 1, 2, 3, 4, 5, 6].filter(
    (d) => !survey.education.isStudent || !survey.education.collegeDays.includes(d)
  );
  if (nonCollegeDays.length > 0 && isRangeFree(occupiedByDay[nonCollegeDays[0]], lunchMin, lunchMin + 40)) {
    pushActivity({
      title: 'Lunch & recharge',
      kind: 'actionable',
      category: 'Nutrition',
      startTime: minutesToTime(lunchMin),
      endTime: minutesToTime(lunchMin + 40),
      daysOfWeek: nonCollegeDays,
      xpReward: 1,
      reminderEnabled: survey.mealRegularity !== 'regular',
      notes: 'Regular balanced meal break.',
      subjectId: null,
    });
  }

  // 5. Learning & Skill Development sessions (placed in open slots without overlap)
  const slotPrefToStart = (pref: 'Morning' | 'Afternoon' | 'Evening' | 'Night') => {
    if (pref === 'Morning') return Math.max(wake + morningMins + 5, 7 * 60);
    if (pref === 'Afternoon') return 14 * 60;
    if (pref === 'Night') return 20 * 60 + 30;
    return 18 * 60;
  };

  for (const skill of survey.learningSkills) {
    const dur = Math.max(15, Math.min(90, skill.sessionMinutes || 35));
    const days = skill.preferredDays.length > 0 ? skill.preferredDays : [1, 2, 3, 4, 5];
    const refDay = days[0];
    const prefStart = slotPrefToStart(skill.preferredTimeSlot);
    const slot =
      findNextFreeSlot(occupiedByDay[refDay], prefStart, dur, sleep - 45) ??
      findNextFreeSlot(occupiedByDay[refDay], wake + morningMins + 10, dur, sleep - 45);

    if (slot) {
      pushActivity({
        title: `${skill.name} practice`,
        kind: 'actionable',
        category: inferSkillCategory(skill.name),
        startTime: minutesToTime(slot.start),
        endTime: minutesToTime(slot.end),
        daysOfWeek: days,
        xpReward: 1,
        reminderEnabled: survey.reminderPreference !== 'off',
        notes: skill.objective || `${skill.level} level practice.`,
        subjectId: null,
      });
    }
  }

  // 6. Optional personal hobby block (weekends or open evening slot)
  if (survey.hobbies.length > 0) {
    const hobbyName = survey.hobbies[0];
    const refSlot = findNextFreeSlot(occupiedByDay[0], 17 * 60, 40, sleep - 60);
    if (refSlot) {
      pushActivity({
        title: `Personal time: ${hobbyName}`,
        kind: 'actionable',
        category: 'Personal',
        startTime: minutesToTime(refSlot.start),
        endTime: minutesToTime(refSlot.end),
        daysOfWeek: [0, 6],
        xpReward: 1,
        reminderEnabled: false,
        notes: 'Enjoyable recharge time.',
        subjectId: null,
      });
    }
  }

  // 7. Daily reflection (30 min before sleep)
  if (survey.includeDailyReflection) {
    const refStart = sleep - 35;
    const refEnd = sleep - 15;
    if (isRangeFree(occupiedByDay[1], refStart, refEnd)) {
      pushActivity({
        title: 'Daily reflection & tomorrow check',
        kind: 'actionable',
        category: 'Recovery',
        startTime: minutesToTime(refStart),
        endTime: minutesToTime(refEnd),
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        xpReward: 1,
        reminderEnabled: survey.reminderPreference !== 'off',
        notes: 'Short calm wrap-up in My Notes.',
        subjectId: null,
      });
    }
  }

  return activities.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/**
 * Suggests open study slots for working on homework on a given date
 * without colliding with any existing fixed commitment or activity.
 */
export function suggestHomeworkSlots(params: {
  date: string;
  activities: TimetableActivity[];
  wakeTime?: string;
  sleepTime?: string;
  slotDurationMinutes?: number;
}): Array<{ startTime: string; endTime: string; label: string }> {
  const { date, activities } = params;
  const weekday = parseLocalDate(date).getDay();
  const wake = timeToMinutes(params.wakeTime ?? '06:30') ?? 6 * 60 + 30;
  const sleep = timeToMinutes(params.sleepTime ?? '22:30') ?? 22 * 60 + 30;
  const dur = params.slotDurationMinutes ?? 45;

  const occupied: OccupiedRange[] = activities
    .filter((a) => a.active && a.daysOfWeek.includes(weekday))
    .map((a) => ({
      start: timeToMinutes(a.startTime) ?? 0,
      end: timeToMinutes(a.endTime) ?? 0,
    }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start);

  const suggestions: Array<{ startTime: string; endTime: string; label: string }> = [];
  const candidateStarts = [17 * 60 + 30, 18 * 60 + 30, 19 * 60 + 30, 10 * 60, 15 * 60, wake + 45];

  for (const cand of candidateStarts) {
    if (suggestions.length >= 3) break;
    const found = findNextFreeSlot(occupied, cand, dur, sleep - 20);
    if (!found) continue;
    const label = `${minutesToTime(found.start)} – ${minutesToTime(found.end)}`;
    if (!suggestions.some((s) => s.label === label)) {
      suggestions.push({
        startTime: minutesToTime(found.start),
        endTime: minutesToTime(found.end),
        label,
      });
      occupied.push(found);
      occupied.sort((a, b) => a.start - b.start);
    }
  }

  return suggestions;
}
