import {
  CalendarEvent,
  Habit,
  Quest,
  Routine,
  ScheduleConflict,
  Task,
  TaskCategory,
  UserSurvey,
  WeekdaySchedule,
  WeeklyChallenge,
  WellbeingEntry,
} from '../types';
import { addDays, parseLocalDate, toLocalDateString } from '../lib/date';
import { generateId } from '../lib/validation';
import { breakdownLocalGoal } from './localPlanner';

export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function createDefaultWeekdaySchedules(): WeekdaySchedule[] {
  return WEEKDAY_NAMES.map((_, idx) => ({
    dayOfWeek: idx,
    hasCommitment: idx >= 1 && idx <= 5,
    commitmentLabel: idx >= 1 && idx <= 5 ? 'College / Work' : 'Free Day',
    busyStart: '09:30',
    busyEnd: '17:00',
  }));
}

export function timeToMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface TimeSlot {
  startMinutes: number;
  endMinutes: number;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  period: 'Morning' | 'Afternoon' | 'Evening';
}

function classifyPeriod(startMin: number): 'Morning' | 'Afternoon' | 'Evening' {
  if (startMin < 12 * 60) return 'Morning';
  if (startMin < 17 * 60) return 'Afternoon';
  return 'Evening';
}

export function getFreeSlotsForWeekday(
  survey: UserSurvey,
  dayOfWeek: number
): TimeSlot[] {
  const wake = timeToMinutes(survey.wakeTime) ?? 7 * 60;
  const sleepRaw = timeToMinutes(survey.sleepTime) ?? 23 * 60;
  const sleep = sleepRaw > wake ? sleepRaw : 23 * 60;

  // Keep a small 30 min buffer after wake and before bed
  const dayStart = Math.min(sleep - 60, wake + 30);
  const dayEnd = Math.max(dayStart + 30, sleep - 30);

  const schedule = survey.weekdaySchedules.find((s) => s.dayOfWeek === dayOfWeek);
  const slots: TimeSlot[] = [];

  if (!schedule || !schedule.hasCommitment) {
    // Split open day into manageable periods
    const mid1 = Math.min(dayEnd, Math.max(dayStart, 12 * 60));
    const mid2 = Math.min(dayEnd, Math.max(mid1, 17 * 60));
    if (mid1 - dayStart >= 30) {
      slots.push({
        startMinutes: dayStart,
        endMinutes: mid1,
        startTime: minutesToTime(dayStart),
        endTime: minutesToTime(mid1),
        durationMinutes: mid1 - dayStart,
        period: 'Morning',
      });
    }
    if (mid2 - mid1 >= 30) {
      slots.push({
        startMinutes: mid1,
        endMinutes: mid2,
        startTime: minutesToTime(mid1),
        endTime: minutesToTime(mid2),
        durationMinutes: mid2 - mid1,
        period: 'Afternoon',
      });
    }
    if (dayEnd - mid2 >= 30) {
      slots.push({
        startMinutes: mid2,
        endMinutes: dayEnd,
        startTime: minutesToTime(mid2),
        endTime: minutesToTime(dayEnd),
        durationMinutes: dayEnd - mid2,
        period: 'Evening',
      });
    }
    return slots;
  }

  const busyStart = timeToMinutes(schedule.busyStart) ?? 9 * 60 + 30;
  const busyEnd = timeToMinutes(schedule.busyEnd) ?? 17 * 60;

  // Before commitment
  if (busyStart - dayStart >= 30) {
    slots.push({
      startMinutes: dayStart,
      endMinutes: busyStart,
      startTime: minutesToTime(dayStart),
      endTime: minutesToTime(busyStart),
      durationMinutes: busyStart - dayStart,
      period: classifyPeriod(dayStart),
    });
  }

  // After commitment (with 30 min decompression buffer)
  const eveningStart = busyEnd + 30;
  if (dayEnd - eveningStart >= 30) {
    slots.push({
      startMinutes: eveningStart,
      endMinutes: dayEnd,
      startTime: minutesToTime(eveningStart),
      endTime: minutesToTime(dayEnd),
      durationMinutes: dayEnd - eveningStart,
      period: classifyPeriod(eveningStart),
    });
  }

  return slots;
}

export interface ConflictItem {
  id: string;
  title: string;
  startMinutes: number;
  endMinutes: number;
  source: 'commitment' | 'event' | 'task';
}

export function detectScheduleConflicts(params: {
  date: string;
  tasks: Task[];
  events: CalendarEvent[];
  weekdaySchedule?: WeekdaySchedule | null;
}): ScheduleConflict[] {
  const { date, tasks, events, weekdaySchedule } = params;
  const items: ConflictItem[] = [];

  if (weekdaySchedule?.hasCommitment) {
    const s = timeToMinutes(weekdaySchedule.busyStart);
    const e = timeToMinutes(weekdaySchedule.busyEnd);
    if (s !== null && e !== null && e > s) {
      items.push({
        id: `busy-${date}`,
        title: weekdaySchedule.commitmentLabel || 'Scheduled commitment',
        startMinutes: s,
        endMinutes: e,
        source: 'commitment',
      });
    }
  }

  for (const ev of events) {
    if (ev.date !== date) continue;
    const s = timeToMinutes(ev.startTime);
    const e = timeToMinutes(ev.endTime);
    if (s !== null && e !== null && e > s) {
      items.push({
        id: ev.id,
        title: ev.title,
        startMinutes: s,
        endMinutes: e,
        source: 'event',
      });
    }
  }

  for (const t of tasks) {
    if (t.taskDate !== date || t.completed) continue;
    const s = timeToMinutes(t.startTime);
    if (s === null) continue;
    const e = timeToMinutes(t.endTime) ?? s + Math.max(15, t.estimatedMinutes);
    if (e > s) {
      items.push({
        id: t.id,
        title: t.title,
        startMinutes: s,
        endMinutes: e,
        source: 'task',
      });
    }
  }

  items.sort((a, b) => a.startMinutes - b.startMinutes);
  const conflicts: ScheduleConflict[] = [];

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      if (b.startMinutes >= a.endMinutes) break;
      const overlapStart = Math.max(a.startMinutes, b.startMinutes);
      const overlapEnd = Math.min(a.endMinutes, b.endMinutes);
      if (overlapEnd > overlapStart) {
        conflicts.push({
          id: `conflict-${a.id}-${b.id}`,
          date,
          firstTitle: a.title,
          secondTitle: b.title,
          overlapWindow: `${minutesToTime(overlapStart)} – ${minutesToTime(overlapEnd)}`,
          reason:
            a.source === 'commitment' || b.source === 'commitment'
              ? 'Overlaps with your weekday commitment block.'
              : 'Two scheduled items overlap in time.',
        });
      }
    }
  }

  return conflicts;
}

export interface GeneratedRoutinePlan {
  routines: Omit<Routine, 'id' | 'createdAt' | 'updatedAt'>[];
  habits: Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'completedDates'>[];
  quests: Omit<Quest, 'id' | 'createdAt' | 'updatedAt'>[];
  starterTasks: Array<{
    title: string;
    category: TaskCategory;
    priority: Task['priority'];
    estimatedMinutes: number;
    preferredTime: string | null;
    startTime: string | null;
    endTime: string | null;
    notes: string;
  }>;
  summary: string;
  safetyNotes: string[];
}

/**
 * Deterministic rule-based recommendation engine.
 * Respects weekday commitments, energy/stress, sleep targets, and physical limitations.
 * Never prescribes aggressive exercise or medical treatments.
 */
export function buildPersonalizedPlanFromSurvey(
  survey: UserSurvey,
  todayStr: string = toLocalDateString()
): GeneratedRoutinePlan {
  const isConstrained =
    survey.baselineEnergy === 'low' || survey.stressLevel === 'high';
  const hasPhysicalLimitation = survey.physicalLimitations.trim().length > 0;
  const durationScale = isConstrained ? 0.75 : 1;

  const routines: GeneratedRoutinePlan['routines'] = [];
  const habits: GeneratedRoutinePlan['habits'] = [];
  const quests: GeneratedRoutinePlan['quests'] = [];
  const starterTasks: GeneratedRoutinePlan['starterTasks'] = [];
  const safetyNotes: string[] = [];

  if (hasPhysicalLimitation) {
    safetyNotes.push(
      `Respecting your noted limitation (${survey.physicalLimitations.trim()}): movement suggestions stay gentle and low-impact.`
    );
  }
  if (survey.medicalConditions.trim().length > 0) {
    safetyNotes.push(
      'LIFEO does not diagnose or prescribe treatments. Follow clinician guidance alongside your personal routine.'
    );
  }
  if (isConstrained) {
    safetyNotes.push(
      'Workload scaled down gently based on your current stress/energy so consistency stays sustainable.'
    );
  }

  const todayWeekday = parseLocalDate(todayStr).getDay();
  const freeSlots = getFreeSlotsForWeekday(survey, todayWeekday);
  const preferredSlot =
    freeSlots.find((s) => s.period === survey.preferredFocusWindow) ??
    freeSlots[freeSlots.length - 1] ??
    null;

  let cursorMin = preferredSlot?.startMinutes ?? 18 * 60 + 30;
  const maxCursorMin = preferredSlot?.endMinutes ?? 21 * 60 + 30;

  const allocateSlot = (minutes: number): { startTime: string | null; endTime: string | null; period: string | null } => {
    if (!preferredSlot) return { startTime: null, endTime: null, period: survey.preferredFocusWindow };
    if (cursorMin + minutes > maxCursorMin) {
      return { startTime: null, endTime: null, period: preferredSlot.period };
    }
    const startTime = minutesToTime(cursorMin);
    const endTime = minutesToTime(cursorMin + minutes);
    cursorMin += minutes + 10; // 10 min breathing room between blocks
    return { startTime, endTime, period: preferredSlot.period };
  };

  // Map selected goals into realistic routines & main/side quests
  const goalSet = new Set(survey.personalGoals.map((g) => g.toLowerCase()));

  if (goalSet.has('learning & academics') || goalSet.has('coding & dsa')) {
    const mins = Math.round(35 * durationScale);
    const slot = allocateSlot(mins);
    routines.push({
      title: 'Focused learning / DSA session',
      category: 'Learning',
      preferredTime: slot.period,
      estimatedMinutes: mins,
      daysOfWeek: [1, 2, 3, 4, 5, 6],
      active: true,
      notes: 'Keep it focused on 1 clear concept or problem.',
    });
    starterTasks.push({
      title: 'Focused learning block (1 topic or problem)',
      category: 'Learning',
      priority: 'Must do',
      estimatedMinutes: mins,
      preferredTime: slot.period,
      startTime: slot.startTime,
      endTime: slot.endTime,
      notes: 'Generated from your onboarding survey.',
    });
    quests.push({
      questType: 'main',
      title: 'Strengthen Learning & Core Skills',
      description: 'Consistent daily progress in study, programming, or languages.',
      category: 'Learning',
      priority: 'Must do',
      startDate: todayStr,
      targetDate: addDays(todayStr, 90),
      status: 'active',
      progressNotes: '',
      milestones: breakdownLocalGoal({
        name: 'Strengthen Learning & Core Skills',
        description: 'programming and dsa',
        category: 'Learning',
      }),
    });
  }

  if (goalSet.has('language learning')) {
    const mins = Math.round(20 * durationScale);
    const slot = allocateSlot(mins);
    routines.push({
      title: 'Daily language practice',
      category: 'Learning',
      preferredTime: slot.period,
      estimatedMinutes: mins,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      active: true,
      notes: 'Short daily recall beats infrequent cramming.',
    });
    starterTasks.push({
      title: 'Language vocab & listening practice',
      category: 'Learning',
      priority: 'Should do',
      estimatedMinutes: mins,
      preferredTime: slot.period,
      startTime: slot.startTime,
      endTime: slot.endTime,
      notes: 'Short consistency block.',
    });
  }

  if (goalSet.has('projects & career')) {
    const mins = Math.round(35 * durationScale);
    const slot = allocateSlot(mins);
    routines.push({
      title: 'Project or career progress block',
      category: 'Projects',
      preferredTime: slot.period,
      estimatedMinutes: mins,
      daysOfWeek: [1, 3, 5, 6],
      active: true,
      notes: 'Ship one small improvement or application step.',
    });
    quests.push({
      questType: 'side',
      title: 'Build Projects & Career Portfolio',
      description: 'Steady progress on personal projects, GitHub, and applications.',
      category: 'Career',
      priority: 'Should do',
      startDate: todayStr,
      targetDate: addDays(todayStr, 60),
      status: 'active',
      progressNotes: '',
      milestones: breakdownLocalGoal({
        name: 'Career Portfolio',
        description: 'resume and applications',
        category: 'Career',
      }),
    });
  }

  if (goalSet.has('fitness & movement') || goalSet.has('health & recovery')) {
    const mins =
      hasPhysicalLimitation || survey.fitnessLevel === 'beginner' || isConstrained
        ? 15
        : 25;
    const slot = allocateSlot(mins);
    const label = hasPhysicalLimitation
      ? 'Gentle mobility & comfort walk'
      : survey.fitnessLevel === 'beginner'
      ? 'Light daily walk & stretch'
      : 'Moderate walk or movement session';

    routines.push({
      title: label,
      category: 'Recovery',
      preferredTime: slot.period,
      estimatedMinutes: mins,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      active: true,
      notes: hasPhysicalLimitation
        ? 'Stop immediately if uncomfortable; keep activity within safe limits.'
        : 'Steady, sustainable movement.',
    });
    starterTasks.push({
      title: label,
      category: 'Recovery',
      priority: 'Should do',
      estimatedMinutes: mins,
      preferredTime: slot.period,
      startTime: slot.startTime,
      endTime: slot.endTime,
      notes: 'Low-friction consistency block.',
    });
    habits.push({
      title: 'Daily movement check-in',
      category: 'Health',
      frequency: 'daily',
      active: true,
      notes: 'Gentle, consistent activity.',
    });
  }

  if (goalSet.has('better sleep') || survey.typicalSleepHours < 7) {
    habits.push({
      title: `Wind down by ${survey.sleepTime}`,
      category: 'Recovery',
      frequency: 'daily',
      active: true,
      notes: 'Protect your preferred sleep window.',
    });
  }

  if (habits.length === 0 || survey.currentHabits.includes('Hydration')) {
    habits.push({
      title: 'Hydration check-in',
      category: 'Nutrition',
      frequency: 'daily',
      active: true,
      notes: 'Simple daily habit.',
    });
  }

  if (starterTasks.length === 0) {
    const slot = allocateSlot(20);
    starterTasks.push({
      title: 'Pick 1 focused priority for today',
      category: 'Personal',
      priority: 'Must do',
      estimatedMinutes: 20,
      preferredTime: slot.period,
      startTime: slot.startTime,
      endTime: slot.endTime,
      notes: 'Starter task — edit or add more anytime.',
    });
  }

  const slotLabel = preferredSlot
    ? `${preferredSlot.period} window (${preferredSlot.startTime}–${preferredSlot.endTime})`
    : `${survey.preferredFocusWindow} window`;

  return {
    routines,
    habits,
    quests,
    starterTasks,
    summary: `Built ${starterTasks.length} starter task${starterTasks.length === 1 ? '' : 's'}, ${routines.length} routine${routines.length === 1 ? '' : 's'}, and ${habits.length} habit${habits.length === 1 ? '' : 's'} placed around your ${slotLabel}.`,
    safetyNotes,
  };
}

export function computeConsistencyStreak(tasks: Task[], todayStr: string = toLocalDateString()): number {
  const completedDates = new Set(tasks.filter((t) => t.completed).map((t) => t.taskDate));
  let streak = 0;
  let cursor = todayStr;
  // Allow streak to continue from yesterday if today has no completion yet
  if (!completedDates.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (completedDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
    if (streak > 365) break;
  }
  return streak;
}

export function computeWeeklyChallenges(params: {
  tasks: Task[];
  wellbeingEntries: WellbeingEntry[];
  todayStr?: string;
}): WeeklyChallenge[] {
  const today = params.todayStr ?? toLocalDateString();
  const weekStart = addDays(today, -6);

  const weekTasks = params.tasks.filter(
    (t) => t.taskDate >= weekStart && t.taskDate <= today && t.completed
  );
  const activeDays = new Set(weekTasks.map((t) => t.taskDate)).size;
  const movementOrRecovery = weekTasks.filter(
    (t) => t.category === 'Health' || t.category === 'Recovery'
  ).length;
  const sleepLogs = params.wellbeingEntries.filter(
    (w) => w.entrySource === 'self_reported' && w.date >= weekStart && w.date <= today && w.sleepHours !== null
  ).length;

  return [
    {
      id: 'wc-tasks-12',
      title: 'Steady Momentum',
      description: 'Complete 12 tasks over the last 7 days.',
      current: weekTasks.length,
      target: 12,
      unit: 'tasks',
      completed: weekTasks.length >= 12,
      category: 'Personal',
    },
    {
      id: 'wc-active-5',
      title: '5-Day Consistency',
      description: 'Check off at least 1 task on 5 different days this week.',
      current: activeDays,
      target: 5,
      unit: 'days',
      completed: activeDays >= 5,
      category: 'Learning',
    },
    {
      id: 'wc-move-3',
      title: 'Care & Recovery',
      description: 'Complete 3 health or recovery tasks this week.',
      current: movementOrRecovery,
      target: 3,
      unit: 'sessions',
      completed: movementOrRecovery >= 3,
      category: 'Recovery',
    },
    {
      id: 'wc-sleep-3',
      title: 'Rest Check-Ins',
      description: 'Log your sleep duration 3 times this week.',
      current: sleepLogs,
      target: 3,
      unit: 'logs',
      completed: sleepLogs >= 3,
      category: 'Health',
    },
  ];
}

export function createNewId(prefix: string): string {
  return generateId(prefix);
}
