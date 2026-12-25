import { AccountabilityInsight, Quest, Task } from '../types';
import { addDays, toLocalDateString } from '../lib/date';

export function computeAccountabilityInsights(params: {
  tasks: Task[];
  quests: Quest[];
  todayStr?: string;
}): AccountabilityInsight[] {
  const today = params.todayStr ?? toLocalDateString();
  const insights: AccountabilityInsight[] = [];

  // 1. Check unfinished tasks from yesterday or past 3 days
  const recentPastStart = addDays(today, -3);
  const unfinishedRecent = params.tasks.filter(
    (t) => !t.completed && t.taskDate >= recentPastStart && t.taskDate < today
  );
  if (unfinishedRecent.length > 0) {
    insights.push({
      id: 'unfinished-recent',
      severity: 'nudge',
      title: `${unfinishedRecent.length} unfinished task${unfinishedRecent.length === 1 ? '' : 's'} from recent days`,
      message:
        'No pressure — consistency matters more than perfection. You can carry these forward to today or drop what no longer matters.',
      actionLabel: 'Move unfinished to today',
      actionType: 'reschedule_unfinished',
    });
  }

  // 2. Compare completion rate of last 3 days vs previous 4 days
  const recentWindow = params.tasks.filter(
    (t) => t.taskDate >= addDays(today, -2) && t.taskDate <= today
  );
  const prevWindow = params.tasks.filter(
    (t) => t.taskDate >= addDays(today, -6) && t.taskDate < addDays(today, -2)
  );
  const recentRate =
    recentWindow.length > 0
      ? recentWindow.filter((t) => t.completed).length / recentWindow.length
      : null;
  const prevRate =
    prevWindow.length > 0
      ? prevWindow.filter((t) => t.completed).length / prevWindow.length
      : null;

  if (recentRate !== null && prevRate !== null && prevRate >= 0.5 && recentRate + 0.25 < prevRate) {
    insights.push({
      id: 'completion-dip',
      severity: 'review',
      title: 'Completion rhythm dipped slightly',
      message: `Recent completion is ${Math.round(recentRate * 100)}% compared to ${Math.round(
        prevRate * 100
      )}% earlier this week. Consider trimming daily tasks to 3–4 essentials until energy rebounds.`,
      actionLabel: 'Open Planner',
      actionType: 'open_planner',
    });
  }

  // 3. Repeatedly postponed tasks (>= 2 postpones)
  const frequentlyPostponed = params.tasks.filter(
    (t) => !t.completed && t.postponedCount >= 2 && t.taskDate >= addDays(today, -7)
  );
  if (frequentlyPostponed.length > 0) {
    insights.push({
      id: 'postponed-pattern',
      severity: 'review',
      title: 'Task postponed multiple times',
      message: `"${frequentlyPostponed[0].title}" has been postponed ${frequentlyPostponed[0].postponedCount} times. Try breaking it into a smaller 15-minute starter step.`,
      actionLabel: 'Review in Planner',
      actionType: 'open_planner',
    });
  }

  // 4. Neglected active main quests (no linked completed task or update in 7+ days)
  const cutoffIso = addDays(today, -7);
  const neglectedMain = params.quests.find((q) => {
    if (q.status !== 'active' || q.questType !== 'main') return false;
    const recentTask = params.tasks.some(
      (t) => t.linkedQuestId === q.id && t.taskDate >= cutoffIso && t.completed
    );
    const updatedRecently = q.updatedAt.slice(0, 10) >= cutoffIso;
    return !recentTask && !updatedRecently;
  });
  if (neglectedMain) {
    insights.push({
      id: `neglected-${neglectedMain.id}`,
      severity: 'info',
      title: `Main Quest check-in: ${neglectedMain.title}`,
      message:
        'You have not logged progress on this quest in the past week. Adding one small 20-minute task today can keep momentum alive.',
      actionLabel: 'View Quests',
      actionType: 'open_quest',
      targetId: neglectedMain.id,
    });
  }

  return insights.slice(0, 3);
}
