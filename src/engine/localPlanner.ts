import {
  DailyReview,
  EnergyLevel,
  GeneratedPlanResponse,
  GoalMilestone,
  PlannedTaskDraft,
  PlannerQuestionsInput,
  PlayerProfile,
  Quest,
  Task,
  TaskCategory,
  TaskPriority,
} from '../types';

export interface PlanningContext {
  profile: PlayerProfile | null;
  activeQuests: Quest[];
  previousTasks: Task[];
  recentReviews: DailyReview[];
}

interface ParsedWindow {
  isLongDay: boolean;
  isFreeDay: boolean;
  collegeHours: number;
  label: string;
}

function parseTimeToMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  const ampm = m[3]?.toLowerCase();
  if (ampm === 'pm' && h < 12) h += 12;
  if (ampm === 'am' && h === 12) h = 0;
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function parseCollegeWindow(collegeTimings: string): ParsedWindow {
  const normalized = collegeTimings.trim().toLowerCase();
  if (
    normalized.includes('no class') ||
    normalized.includes('holiday') ||
    normalized.includes('off') ||
    normalized.includes('weekend') ||
    normalized === 'none'
  ) {
    return { isLongDay: false, isFreeDay: true, collegeHours: 0, label: 'Free day (no fixed classes)' };
  }

  const rangeMatch = collegeTimings.match(
    /(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*[-–to]+\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
  );
  if (rangeMatch) {
    const start = parseTimeToMinutes(rangeMatch[1]);
    const end = parseTimeToMinutes(rangeMatch[2]);
    if (start !== null && end !== null && end > start) {
      const hours = (end - start) / 60;
      const isLongDay = end >= 18 * 60 + 30 || hours >= 9;
      return {
        isLongDay,
        isFreeDay: false,
        collegeHours: Math.round(hours * 10) / 10,
        label: isLongDay ? `Long day (${hours.toFixed(1)}h)` : `Regular day (${hours.toFixed(1)}h)`,
      };
    }
  }

  return {
    isLongDay: false,
    isFreeDay: false,
    collegeHours: 8,
    label: 'Standard schedule window',
  };
}

export function inferCategory(text: string): TaskCategory {
  const s = text.toLowerCase();
  if (/(internship|job|resume|cv|apply|interview|linkedin|career|application)/.test(s)) return 'Career';
  if (/(wrist|physio|stretch|mobility|recovery|rest|sleep|nap|foam)/.test(s)) return 'Recovery';
  if (/(meal|eat|breakfast|lunch|dinner|cook|water|hydrat|protein|salad|diet|nutrition)/.test(s)) return 'Nutrition';
  if (/(walk|run|gym|workout|exercise|health|yoga|meditat|steps)/.test(s)) return 'Health';
  if (/(college|class|lecture|exam|assignment|lab|report|submit|quiz|viva|midterm|notes|academic|homework)/.test(s)) return 'College';
  if (/(project|app|build|feature|deploy|github|repo|portfolio|lifeos|api|backend|frontend|bug)/.test(s)) return 'Projects';
  if (/(python|dsa|leetcode|algorithm|japanese|jlpt|kanji|hiragana|katakana|vocab|anki|study|learn|read|course|practice|language)/.test(s)) return 'Learning';
  return 'Personal';
}

function isLargeActivity(text: string): boolean {
  const s = text.toLowerCase();
  return /(entire|complete|whole|full|finish\s+all|master|build\s+app|prepare\s+for\s+exam|big\s+project|refactor\s+everything|all\s+chapters|neetcode)/.test(
    s
  );
}

function splitActivities(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/\s*(?:,|;|\+|\n|\band\b|\bthen\b)\s*/i)
    .map((part) => part.replace(/^[-•*\d.)]+\s*/, '').trim())
    .filter((part) => part.length >= 3);
}

function cleanDurationFromText(text: string, defaultMinutes: number): {
  title: string;
  minutes: number;
} {
  const m = text.match(/(\d{1,3})\s*(?:min|mins|minute|minutes|m)\b/i);
  if (m) {
    const mins = Math.max(10, Math.min(90, Number(m[1])));
    return { title: text.trim(), minutes: mins };
  }
  const h = text.match(/(\d(?:\.\d+)?)\s*(?:hr|hrs|hour|hours|h)\b/i);
  if (h) {
    const mins = Math.max(15, Math.min(60, Math.round(Number(h[1]) * 60)));
    return { title: text.trim(), minutes: mins };
  }
  return { title: text.trim(), minutes: defaultMinutes };
}

function getReviewAdaptation(reviews: DailyReview[]): {
  shouldLighten: boolean;
  reason: string;
} {
  if (reviews.length === 0) return { shouldLighten: false, reason: '' };
  const latest = reviews[0];
  const combined = `${latest.workloadManageable} ${latest.changeTomorrow}`.toLowerCase();
  const shouldLighten = /(too heavy|heavy|overload|overwhelm|tired|exhaust|burn|unmanageable|too much|stress|less)/.test(
    combined
  );
  return {
    shouldLighten,
    reason: shouldLighten ? 'Workload lightened from your latest review.' : '',
  };
}

function dedupeKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .slice(0, 40);
}

export function generateLocalPlan(
  input: PlannerQuestionsInput,
  ctx: PlanningContext
): GeneratedPlanResponse {
  const windowInfo = parseCollegeWindow(input.collegeTimings);
  const reviewAdapt = getReviewAdaptation(ctx.recentReviews);
  const energy: EnergyLevel = input.energyLevel || 'medium';
  const sleepTarget = ctx.profile?.sleepTargetHours ?? 7.5;

  let maxTasks = windowInfo.isFreeDay ? 7 : windowInfo.isLongDay ? 4 : 6;
  let maxMinutes = windowInfo.isFreeDay ? 240 : windowInfo.isLongDay ? 120 : 180;

  if (energy === 'low') {
    maxTasks = Math.max(3, maxTasks - 2);
    maxMinutes = Math.round(maxMinutes * 0.7);
  } else if (energy === 'high' && !windowInfo.isLongDay) {
    maxTasks += 1;
    maxMinutes = Math.round(maxMinutes * 1.15);
  }

  if (reviewAdapt.shouldLighten) {
    maxTasks = Math.max(3, maxTasks - 1);
    maxMinutes = Math.round(maxMinutes * 0.75);
  }

  const tasks: PlannedTaskDraft[] = [];
  const seen = new Set<string>();
  let totalMinutes = 0;

  const tryAdd = (candidate: Omit<PlannedTaskDraft, 'temp_id'>): boolean => {
    if (tasks.length >= maxTasks) return false;
    const key = dedupeKey(candidate.title);
    if (!key || seen.has(key)) return false;
    if (totalMinutes + candidate.estimated_minutes > maxMinutes && tasks.length >= 2) {
      return false;
    }
    seen.add(key);
    totalMinutes += candidate.estimated_minutes;
    tasks.push({
      ...candidate,
      temp_id: `local-${tasks.length + 1}-${input.planDate}`,
    });
    return true;
  };

  for (const item of splitActivities(input.deadlines).slice(0, 2)) {
    const parsed = cleanDurationFromText(item, 40);
    tryAdd({
      title: isLargeActivity(item) ? `First focused step: ${parsed.title}` : parsed.title,
      category: 'College',
      priority: 'Must do',
      estimated_minutes: Math.min(45, parsed.minutes),
      preferred_time: 'Evening',
      notes: 'From your deadlines.',
    });
  }

  for (const appt of splitActivities(input.appointments).slice(0, 1)) {
    tryAdd({
      title: `Prepare & attend: ${appt}`,
      category: inferCategory(appt),
      priority: 'Must do',
      estimated_minutes: 30,
      preferred_time: 'Scheduled',
      notes: 'Fixed commitment accounted for.',
    });
  }

  for (const item of splitActivities(input.additionalPriorities)) {
    if (isLargeActivity(item)) {
      const cat = inferCategory(item);
      tryAdd({
        title: `Outline: ${item.slice(0, 80)}`,
        category: cat,
        priority: 'Must do',
        estimated_minutes: 25,
        preferred_time: ctx.profile?.preferredFocusWindow ?? 'Evening',
        notes: 'Large activity split into manageable steps.',
      });
      tryAdd({
        title: `First block: ${item.slice(0, 80)}`,
        category: cat,
        priority: 'Should do',
        estimated_minutes: 35,
        preferred_time: ctx.profile?.preferredFocusWindow ?? 'Evening',
        notes: 'Focused progress block.',
      });
    } else {
      const parsed = cleanDurationFromText(item, 30);
      tryAdd({
        title: parsed.title,
        category: inferCategory(item),
        priority: tasks.length < 2 ? 'Must do' : 'Should do',
        estimated_minutes: parsed.minutes,
        preferred_time: windowInfo.isFreeDay ? 'Morning' : (ctx.profile?.preferredFocusWindow ?? 'Evening'),
        notes: 'Added from your stated priorities.',
      });
    }
  }

  const unfinished = ctx.previousTasks
    .filter((t) => !t.completed && t.postponedCount < 3)
    .sort((a, b) => {
      const rank = (p: TaskPriority) => (p === 'Must do' ? 0 : p === 'Should do' ? 1 : 2);
      return rank(a.priority) - rank(b.priority);
    });

  let carriedCount = 0;
  for (const prev of unfinished) {
    if (carriedCount >= 2) break;
    if (
      tryAdd({
        title: prev.title,
        category: prev.category,
        priority: prev.priority === 'Optional' ? 'Should do' : prev.priority,
        estimated_minutes: Math.min(40, prev.estimatedMinutes),
        preferred_time: prev.preferredTime,
        notes: 'Carried forward selectively from previous checklist.',
      })
    ) {
      carriedCount += 1;
    }
  }

  for (const quest of ctx.activeQuests) {
    if (tasks.length >= maxTasks) break;
    const nextMs = quest.milestones.find((m) => !m.completed);
    tryAdd({
      title: nextMs ? nextMs.title : `Progress on ${quest.title}`,
      category: quest.category,
      priority: quest.questType === 'main' ? 'Should do' : 'Optional',
      estimated_minutes: Math.min(35, nextMs?.estimated_minutes ?? 30),
      preferred_time: windowInfo.isFreeDay ? 'Afternoon' : 'Evening',
      notes: `Linked to ${quest.questType === 'main' ? 'Main Quest' : 'Side Quest'}: ${quest.title}`,
    });
  }

  if (tasks.length === 0) {
    tryAdd({
      title: 'Pick 1 focused task to start the day',
      category: 'Personal',
      priority: 'Must do',
      estimated_minutes: 20,
      preferred_time: null,
      notes: 'No specific inputs provided — keep it simple.',
    });
  }

  const reasoningParts = [
    windowInfo.label,
    `Energy: ${energy}`,
    `${tasks.length} tasks (~${totalMinutes} min)`,
    `Sleep target: ${sleepTarget}h`,
  ];
  if (carriedCount > 0) reasoningParts.push(`Carried ${carriedCount}`);
  if (reviewAdapt.reason) reasoningParts.push(reviewAdapt.reason);

  return {
    ai_insight: windowInfo.isLongDay
      ? 'Long day ahead — keep tasks light and protect recovery.'
      : energy === 'low'
      ? 'Low-energy plan: focus on essentials first.'
      : `Balanced local plan ready (${tasks.length} tasks, ~${totalMinutes} min).`,
    ai_reasoning: reasoningParts.join(' • '),
    tasks,
  };
}

export function breakdownLocalGoal(input: {
  name: string;
  description: string;
  category: TaskCategory;
}): GoalMilestone[] {
  const s = `${input.name} ${input.description}`.toLowerCase();
  const baseId = Date.now();

  let titles: Array<{ title: string; minutes: number }>;
  if (/(python|dsa|algorithm|leetcode|coding)/.test(s)) {
    titles = [
      { title: 'Review core concepts & complexity basics', minutes: 30 },
      { title: 'Solve 3 easy warm-up problems', minutes: 45 },
      { title: 'Practice 3 medium pattern problems', minutes: 45 },
      { title: 'Document takeaways & common mistakes', minutes: 20 },
      { title: 'Re-solve tricky problems without hints', minutes: 35 },
    ];
  } else if (/(japanese|jlpt|kanji|hiragana|katakana)/.test(s)) {
    titles = [
      { title: 'Set up daily 15-min vocab review routine', minutes: 20 },
      { title: 'Learn next 25 core words or characters', minutes: 25 },
      { title: 'Complete 1 short grammar lesson', minutes: 25 },
      { title: 'Do 15 min beginner listening practice', minutes: 15 },
      { title: 'Weekly recall quiz & note weak items', minutes: 20 },
    ];
  } else if (input.category === 'Career') {
    titles = [
      { title: 'Polish resume & highlight key projects', minutes: 35 },
      { title: 'Shortlist 10 target roles or internships', minutes: 30 },
      { title: 'Submit first batch of applications', minutes: 40 },
      { title: 'Prepare concise project walkthrough notes', minutes: 25 },
    ];
  } else if (input.category === 'Projects') {
    titles = [
      { title: `Define MVP scope for ${input.name}`, minutes: 25 },
      { title: 'Sketch core architecture & screens', minutes: 30 },
      { title: 'Build first working vertical slice', minutes: 45 },
      { title: 'Test edge cases & fix issues', minutes: 35 },
      { title: 'Polish README & deploy', minutes: 25 },
    ];
  } else {
    titles = [
      { title: `Clarify first concrete step for ${input.name}`, minutes: 20 },
      { title: 'Complete initial focused session', minutes: 30 },
      { title: 'Review progress & remove blockers', minutes: 20 },
      { title: 'Complete follow-up milestone session', minutes: 35 },
    ];
  }

  return titles.map((item, idx) => ({
    id: `ms-${baseId}-${idx}`,
    title: item.title,
    completed: false,
    estimated_minutes: item.minutes,
  }));
}
