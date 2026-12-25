import {
  Achievement,
  DEFAULT_XP_CONFIG,
  LevelProgress,
  Quest,
  Task,
  WellbeingEntry,
  XPConfig,
  XPEvent,
} from '../types';

/**
 * Threshold required to advance FROM `level` TO `level + 1`.
 * Default progression (base=15, step=5):
 *   Level 1 -> 2: 15 XP
 *   Level 2 -> 3: 20 XP (total 35)
 *   Level 3 -> 4: 25 XP (total 60)
 *   Level 4 -> 5: 30 XP (total 90)
 */
export function getXpThresholdForLevel(
  level: number,
  config: XPConfig = DEFAULT_XP_CONFIG
): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const base = Math.max(1, Math.round(config.baseThreshold));
  const step = Math.max(0, Math.round(config.thresholdStep));
  return base + (safeLevel - 1) * step;
}

export function calculateLevelProgress(
  totalXp: number,
  config: XPConfig = DEFAULT_XP_CONFIG
): LevelProgress {
  const safeTotal = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeTotal;
  let threshold = getXpThresholdForLevel(level, config);

  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = getXpThresholdForLevel(level, config);
  }

  const progressPercent = threshold > 0 ? Math.min(100, Math.round((remaining / threshold) * 100)) : 0;

  return {
    level,
    totalXp: safeTotal,
    xpIntoCurrentLevel: remaining,
    xpRequiredForNextLevel: threshold,
    progressPercent,
    nextLevelAtTotalXp: safeTotal + (threshold - remaining),
  };
}

/**
 * Strict idempotent XP calculation from stored XP events.
 * Duplicate events for the same taskId are ignored so XP can NEVER be double-awarded.
 */
export function computeTotalXpFromEvents(events: XPEvent[]): number {
  const seenTasks = new Set<string>();
  let total = 0;
  for (const ev of events) {
    if (seenTasks.has(ev.taskId)) continue;
    seenTasks.add(ev.taskId);
    total += Math.max(0, ev.amount);
  }
  return total;
}

export function hasTaskBeenAwardedXp(taskId: string, events: XPEvent[]): boolean {
  return events.some((e) => e.taskId === taskId);
}

export function createXpEventForTask(
  task: Task,
  config: XPConfig = DEFAULT_XP_CONFIG
): XPEvent {
  return {
    id: `xp-${task.id}`,
    taskId: task.id,
    taskTitle: task.title,
    taskDate: task.taskDate,
    category: task.category,
    amount: Math.max(1, Math.round(config.xpPerTask || 1)),
    awardedAt: new Date().toISOString(),
  };
}

export function evaluateAchievements(params: {
  totalXp: number;
  level: number;
  tasks: Task[];
  quests: Quest[];
  wellbeingEntries: WellbeingEntry[];
}): Achievement[] {
  const { totalXp, level, tasks, quests, wellbeingEntries } = params;
  const completedTasks = tasks.filter((t) => t.completed);
  const completedDates = new Set(completedTasks.map((t) => t.taskDate));
  const completedQuests = quests.filter((q) => q.status === 'completed');
  const mainQuests = quests.filter((q) => q.questType === 'main');

  const firstCompletionAt =
    completedTasks.map((t) => t.completedAt).filter(Boolean).sort()[0] ?? null;

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete your first task and earn your first XP.',
      icon: 'Sparkles',
      conditionLabel: '1 XP earned',
      unlockedAt: totalXp >= 1 ? firstCompletionAt || new Date().toISOString() : null,
    },
    {
      id: 'ten-strong',
      title: 'Momentum Builder',
      description: 'Complete 10 tasks across your planner.',
      icon: 'Flame',
      conditionLabel: '10 tasks completed',
      unlockedAt: totalXp >= 10 ? new Date().toISOString() : null,
    },
    {
      id: 'level-two',
      title: 'Level Up',
      description: 'Reach Level 2 through consistent daily actions.',
      icon: 'ArrowUpCircle',
      conditionLabel: 'Reach Level 2',
      unlockedAt: level >= 2 ? new Date().toISOString() : null,
    },
    {
      id: 'quest-architect',
      title: 'Quest Architect',
      description: 'Define at least one Main Quest for your long-term vision.',
      icon: 'Swords',
      conditionLabel: '1 Main Quest created',
      unlockedAt: mainQuests.length >= 1 ? mainQuests[0].createdAt : null,
    },
    {
      id: 'consistent-week',
      title: 'Seven-Day Rhythm',
      description: 'Complete at least one task on 7 different dates.',
      icon: 'CalendarCheck',
      conditionLabel: '7 active days',
      unlockedAt: completedDates.size >= 7 ? new Date().toISOString() : null,
    },
    {
      id: 'wellbeing-keeper',
      title: 'Balanced Player',
      description: 'Log 3 private wellbeing check-ins.',
      icon: 'HeartPulse',
      conditionLabel: '3 wellbeing entries',
      unlockedAt:
        wellbeingEntries.length >= 3
          ? wellbeingEntries.sort((a, b) => a.date.localeCompare(b.date))[2].createdAt
          : null,
    },
    {
      id: 'quest-finisher',
      title: 'Boss Defeated',
      description: 'Complete any Main or Side Quest.',
      icon: 'Trophy',
      conditionLabel: '1 Quest completed',
      unlockedAt: completedQuests.length >= 1 ? completedQuests[0].updatedAt : null,
    },
    {
      id: 'level-five',
      title: 'Veteran Operator',
      description: 'Reach Level 5 through sustained progress.',
      icon: 'Crown',
      conditionLabel: 'Reach Level 5',
      unlockedAt: level >= 5 ? new Date().toISOString() : null,
    },
  ];
}
