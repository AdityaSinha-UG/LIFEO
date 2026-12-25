import { describe, it, expect } from 'vitest';
import {
  calculateLevelProgress,
  computeTotalXpFromEvents,
  getXpThresholdForLevel,
  hasTaskBeenAwardedXp,
} from '../engine/xpEngine';
import { parseLocalCommand } from '../engine/commandParser';
import { createDefaultProfile } from '../db/indexedDb';
import { generateLocalPlan } from '../engine/localPlanner';
import { computeAccountabilityInsights } from '../engine/accountabilityEngine';
import { classifyLifeOSItem } from '../engine/categorizer';
import { addDays, getCalendarMonthGrid, toLocalDateString } from '../lib/date';
import { Routine, Task, XPEvent } from '../types';

describe('XP & Level Engine', () => {
  it('follows the default progression curve (15, 20, 25, 30...)', () => {
    expect(getXpThresholdForLevel(1)).toBe(15);
    expect(getXpThresholdForLevel(2)).toBe(20);
    expect(getXpThresholdForLevel(3)).toBe(25);
    expect(getXpThresholdForLevel(4)).toBe(30);
  });

  it('computes accurate levels across thresholds', () => {
    expect(calculateLevelProgress(0).level).toBe(1);
    expect(calculateLevelProgress(14).level).toBe(1);
    expect(calculateLevelProgress(15).level).toBe(2);
    expect(calculateLevelProgress(15).xpIntoCurrentLevel).toBe(0);
    expect(calculateLevelProgress(15).xpRequiredForNextLevel).toBe(20);
    expect(calculateLevelProgress(35).level).toBe(3);
    expect(calculateLevelProgress(60).level).toBe(4);
  });

  it('prevents duplicate XP awards for the same taskId', () => {
    const events: XPEvent[] = [
      { id: 'e1', taskId: 'task-a', taskTitle: 'Task A', taskDate: '2026-12-25', category: 'Learning', amount: 1, awardedAt: '' },
      { id: 'e2', taskId: 'task-a', taskTitle: 'Task A dup', taskDate: '2026-12-25', category: 'Learning', amount: 1, awardedAt: '' },
      { id: 'e3', taskId: 'task-b', taskTitle: 'Task B', taskDate: '2026-12-25', category: 'Learning', amount: 1, awardedAt: '' },
    ];
    expect(computeTotalXpFromEvents(events)).toBe(2);
    expect(hasTaskBeenAwardedXp('task-a', events)).toBe(true);
    expect(hasTaskBeenAwardedXp('task-c', events)).toBe(false);
  });

  it('supports custom configurable thresholds', () => {
    const cfg = { xpPerTask: 1, baseThreshold: 10, thresholdStep: 10 };
    expect(calculateLevelProgress(9, cfg).level).toBe(1);
    expect(calculateLevelProgress(10, cfg).level).toBe(2);
    expect(calculateLevelProgress(30, cfg).level).toBe(3);
  });
});

describe('Local Command Parser', () => {
  const baseProfile = createDefaultProfile();
  const existingRoutine: Routine = {
    id: 'r-jp',
    title: 'Japanese learning session',
    category: 'Learning',
    preferredTime: 'Morning',
    estimatedMinutes: 25,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    active: true,
    notes: '',
    createdAt: '',
    updatedAt: '',
  };

  it('updates existing routine instead of duplicating on Edit My Routine', () => {
    const res = parseLocalCommand(
      'My college schedule has changed. I now have more free time in the evening. Move my Japanese learning session to evening and add time for DSA.',
      { profile: baseProfile, quests: [], routines: [existingRoutine], tasks: [], selectedDate: '2026-12-25' },
      'edit_life'
    );
    const updateAct = res.actions.find((a) => a.type === 'update_routine');
    expect(updateAct).toBeDefined();
    expect(updateAct?.targetId).toBe('r-jp');
    expect(updateAct?.payload.preferredTime).toBe('Evening');
    expect(res.actions.some((a) => a.type === 'update_profile')).toBe(true);
  });

  it('parses onboarding ambitions into structured quests without inventing times', () => {
    const res = parseLocalCommand(
      'I want to clear JLPT N5, improve DSA, build projects, and apply for internships.',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-25' },
      'onboarding'
    );
    expect(res.actions.some((a) => a.label.includes('JLPT N5'))).toBe(true);
    expect(res.actions.some((a) => a.label.includes('DSA'))).toBe(true);
    expect(res.actions.some((a) => a.label.includes('Internship'))).toBe(true);
    expect(res.clarifyingQuestions.length).toBeGreaterThan(0);
  });

  it('transparently rejects unsupported external/medical instructions', () => {
    const res = parseLocalCommand(
      'Sync my Google Calendar and diagnose my hormone levels',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-25' },
      'command'
    );
    expect(res.intent).toBe('unsupported');
    expect(res.actions.length).toBe(0);
    expect(res.conciseResponse).toBe('Unable to complete this change.');
  });
});

describe('Local Planner & Accountability', () => {
  it('generates balanced plan respecting low energy', () => {
    const plan = generateLocalPlan(
      {
        planDate: '2026-12-26',
        collegeTimings: '9:30 AM - 5:30 PM',
        deadlines: 'Submit lab report',
        appointments: '',
        additionalPriorities: 'Japanese vocab, DSA problem',
        energyLevel: 'low',
      },
      { profile: createDefaultProfile(), activeQuests: [], previousTasks: [], recentReviews: [] }
    );
    expect(plan.tasks.length).toBeGreaterThan(0);
    expect(plan.tasks.length).toBeLessThanOrEqual(4);
  });

  it('surfaces constructive nudge for recent unfinished tasks', () => {
    const today = toLocalDateString();
    const tasks: Task[] = [
      {
        id: 't1',
        dailyPlanId: null,
        taskDate: addDays(today, -1),
        title: 'Review notes',
        category: 'Learning',
        priority: 'Should do',
        estimatedMinutes: 20,
        preferredTime: null,
        completed: false,
        completedAt: null,
        xpAwarded: false,
        postponedCount: 0,
        sortOrder: 0,
        source: 'manual',
        linkedQuestId: null,
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ];
    const insights = computeAccountabilityInsights({ tasks, quests: [], todayStr: today });
    expect(insights.some((i) => i.actionType === 'reschedule_unfinished')).toBe(true);
  });

  it('builds 42-cell month calendar grid', () => {
    const grid = getCalendarMonthGrid(2026, 11);
    expect(grid).toHaveLength(42);
  });
});

describe('Automatic Categorisation & Activity Feedback', () => {
  const baseProfile = createDefaultProfile();

  it('classifies daily tasks, routines, and habits as DAILY QUESTS', () => {
    expect(classifyLifeOSItem('Evening walk routine').category).toBe('DAILY QUESTS');
    expect(classifyLifeOSItem('Daily hydration habit').category).toBe('DAILY QUESTS');
    expect(classifyLifeOSItem('anything', 'task').category).toBe('DAILY QUESTS');
  });

  it('classifies major long-term objectives as MAIN GOALS', () => {
    expect(classifyLifeOSItem('Clear JLPT N5').category).toBe('MAIN GOALS');
    expect(classifyLifeOSItem('Master data structures and algorithms').category).toBe('MAIN GOALS');
    expect(classifyLifeOSItem('something big', 'main').category).toBe('MAIN GOALS');
  });

  it('classifies supporting or optional goals as SIDE QUESTS', () => {
    expect(classifyLifeOSItem('Polish GitHub portfolio').category).toBe('SIDE QUESTS');
    expect(classifyLifeOSItem('Apply for internships').category).toBe('SIDE QUESTS');
    expect(classifyLifeOSItem('something small', 'side').category).toBe('SIDE QUESTS');
  });

  it('marks ambiguous items as unclear instead of guessing', () => {
    const result = classifyLifeOSItem('Organize files');
    expect(result.confidence).toBe('unclear');
    expect(result.category).toBeNull();
  });

  it('asks for clarification when command goal category is unclear', () => {
    const res = parseLocalCommand(
      'Create goal: Organize files',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-26' },
      'command'
    );
    expect(res.conciseResponse).toBe('I need clarification.');
    expect(res.actions).toHaveLength(0);
    expect(res.clarifyingQuestions[0]).toContain('DAILY QUESTS, MAIN GOALS, or SIDE QUESTS');
  });

  it('labels proposed command actions with their LIFEOS category', () => {
    const resMain = parseLocalCommand(
      'Create main quest: Clear JLPT N5',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-26' },
      'command'
    );
    expect(resMain.actions[0]?.detail).toContain('MAIN GOALS');

    const resSide = parseLocalCommand(
      'Create side quest: Apply for internships',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-26' },
      'command'
    );
    expect(resSide.actions[0]?.detail).toContain('SIDE QUESTS');

    const resTask = parseLocalCommand(
      'Add task: Read 10 pages 20 min',
      { profile: baseProfile, quests: [], routines: [], tasks: [], selectedDate: '2026-12-26' },
      'command'
    );
    expect(resTask.actions[0]?.detail).toContain('DAILY QUESTS');
  });
});
