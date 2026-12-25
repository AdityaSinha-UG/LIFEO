import {
  DEFAULT_XP_CONFIG,
  Habit,
  PlayerProfile,
  Quest,
  Routine,
  Task,
  WellbeingEntry,
  XPEvent,
} from '../types';
import { addDays, toLocalDateString } from './date';

export function buildDemoDataset(): {
  profile: PlayerProfile;
  quests: Quest[];
  routines: Routine[];
  habits: Habit[];
  tasks: Task[];
  xpEvents: XPEvent[];
  wellbeingEntries: WellbeingEntry[];
} {
  const today = toLocalDateString();
  const now = new Date().toISOString();

  const profile: PlayerProfile = {
    id: 'player-profile',
    username: 'Demo Operator',
    title: 'Demo Mode (Sample Data)',
    avatarId: 'custom-pfp',
    accentTheme: 'lime',
    onboardingCompleted: true,
    scheduleSummary: 'College Mon–Fri 9:30 AM to 5:30 PM. Free evenings for learning and projects.',
    usualScheduleStart: '09:30',
    usualScheduleEnd: '17:30',
    preferredFocusWindow: 'Evening',
    sleepTargetHours: 7.5,
    dailyStudyTargetMinutes: 90,
    exerciseRestrictions: 'Optional: keep wrist-safe mobility when tired.',
    notificationsEnabled: false,
    dailyReminderTime: '21:00',
    xpConfig: { ...DEFAULT_XP_CONFIG },
    isDemoMode: true,
    createdAt: addDays(today, -14) + 'T08:00:00.000Z',
    updatedAt: now,
  };

  const quests: Quest[] = [
    {
      id: 'demo-q-jlpt',
      questType: 'main',
      title: 'Clear JLPT N5',
      description: 'Build daily consistency in Japanese vocabulary, grammar, and listening comprehension.',
      category: 'Learning',
      priority: 'Must do',
      startDate: addDays(today, -14),
      targetDate: addDays(today, 120),
      status: 'active',
      progressNotes: 'Staying steady at 15–20 minutes on college days.',
      milestones: [
        { id: 'dm-1', title: 'Master Hiragana & Katakana recall', completed: true, completed_at: addDays(today, -10) + 'T18:00:00.000Z', estimated_minutes: 30 },
        { id: 'dm-2', title: 'Learn first 150 core N5 words', completed: true, completed_at: addDays(today, -4) + 'T19:00:00.000Z', estimated_minutes: 45 },
        { id: 'dm-3', title: 'Complete basic particle grammar drills', completed: false, estimated_minutes: 30 },
        { id: 'dm-4', title: 'Finish 20 short N5 listening clips', completed: false, estimated_minutes: 25 },
      ],
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-q-dsa',
      questType: 'main',
      title: 'Improve Programming & DSA',
      description: 'Strengthen problem-solving speed and core data structures for technical interviews.',
      category: 'Learning',
      priority: 'Must do',
      startDate: addDays(today, -14),
      targetDate: addDays(today, 90),
      status: 'active',
      progressNotes: 'Focusing on arrays, hash maps, and sliding window.',
      milestones: [
        { id: 'dm-5', title: 'Review Big-O & core Python patterns', completed: true, completed_at: addDays(today, -9) + 'T19:00:00.000Z', estimated_minutes: 30 },
        { id: 'dm-6', title: 'Solve 15 easy array & hash-map problems', completed: false, estimated_minutes: 45 },
        { id: 'dm-7', title: 'Complete 10 medium two-pointer problems', completed: false, estimated_minutes: 45 },
      ],
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-q-projects',
      questType: 'main',
      title: 'Build Development Projects',
      description: 'Ship clean, documented projects that demonstrate end-to-end engineering skills.',
      category: 'Projects',
      priority: 'Should do',
      startDate: addDays(today, -12),
      targetDate: addDays(today, 60),
      status: 'active',
      progressNotes: 'Polishing local-first web platform features.',
      milestones: [
        { id: 'dm-8', title: 'Finalize MVP architecture', completed: true, completed_at: addDays(today, -8) + 'T20:00:00.000Z', estimated_minutes: 30 },
        { id: 'dm-9', title: 'Ship core interactive planner flow', completed: false, estimated_minutes: 45 },
      ],
      createdAt: addDays(today, -12) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-q-intern',
      questType: 'side',
      title: 'Apply for Summer Internships',
      description: 'Submit steady, well-tailored applications each week.',
      category: 'Career',
      priority: 'Should do',
      startDate: addDays(today, -7),
      targetDate: addDays(today, 30),
      status: 'active',
      progressNotes: 'Resume updated.',
      milestones: [
        { id: 'dm-10', title: 'Update resume project bullets', completed: true, completed_at: addDays(today, -5) + 'T20:00:00.000Z', estimated_minutes: 25 },
        { id: 'dm-11', title: 'Shortlist 10 target companies', completed: false, estimated_minutes: 30 },
        { id: 'dm-12', title: 'Send first 5 applications', completed: false, estimated_minutes: 40 },
      ],
      createdAt: addDays(today, -7) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-q-github',
      questType: 'side',
      title: 'Polish GitHub Portfolio',
      description: 'Add clean READMEs, screenshots, and clear setup instructions.',
      category: 'Projects',
      priority: 'Optional',
      startDate: addDays(today, -6),
      targetDate: addDays(today, 21),
      status: 'active',
      progressNotes: '',
      milestones: [
        { id: 'dm-13', title: 'Pin top 4 repositories', completed: false, estimated_minutes: 15 },
      ],
      createdAt: addDays(today, -6) + 'T08:00:00.000Z',
      updatedAt: now,
    },
  ];

  const routines: Routine[] = [
    {
      id: 'demo-r-jp',
      title: 'Japanese vocab & listening',
      category: 'Learning',
      preferredTime: 'Evening',
      estimatedMinutes: 20,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      active: true,
      notes: 'Keep streak light and consistent.',
      linkedQuestId: 'demo-q-jlpt',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-r-dsa',
      title: 'DSA practice problem',
      category: 'Learning',
      preferredTime: 'Evening',
      estimatedMinutes: 35,
      daysOfWeek: [1, 2, 3, 4, 5],
      active: true,
      notes: '1 focused problem with notes.',
      linkedQuestId: 'demo-q-dsa',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-r-walk',
      title: 'Evening walk & mobility',
      category: 'Recovery',
      preferredTime: 'Evening',
      estimatedMinutes: 20,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      active: true,
      notes: 'Low-impact recovery walk.',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
  ];

  const habits: Habit[] = [
    {
      id: 'demo-h-water',
      title: 'Hydrate (2L+ water)',
      category: 'Nutrition',
      frequency: 'daily',
      completedDates: [
        addDays(today, -6),
        addDays(today, -5),
        addDays(today, -4),
        addDays(today, -2),
        addDays(today, -1),
      ],
      active: true,
      notes: '',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-h-jp',
      title: '15-min Japanese review',
      category: 'Learning',
      frequency: 'daily',
      completedDates: [
        addDays(today, -6),
        addDays(today, -5),
        addDays(today, -3),
        addDays(today, -2),
        addDays(today, -1),
      ],
      active: true,
      notes: '',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'demo-h-move',
      title: 'Daily movement check-in',
      category: 'Recovery',
      frequency: 'daily',
      completedDates: [addDays(today, -5), addDays(today, -3), addDays(today, -1)],
      active: true,
      notes: '',
      createdAt: addDays(today, -14) + 'T08:00:00.000Z',
      updatedAt: now,
    },
  ];

  const tasks: Task[] = [];
  const xpEvents: XPEvent[] = [];

  const pastTemplates: Array<{ title: string; category: Task['category']; questId: string | null }> = [
    { title: 'Japanese vocab review (15 min)', category: 'Learning', questId: 'demo-q-jlpt' },
    { title: 'Solve 1 DSA array problem', category: 'Learning', questId: 'demo-q-dsa' },
    { title: 'Evening walk & stretch', category: 'Recovery', questId: null },
    { title: 'Update project README', category: 'Projects', questId: 'demo-q-projects' },
  ];

  for (let d = 6; d >= 1; d -= 1) {
    const dateStr = addDays(today, -d);
    const countDone = d === 4 ? 2 : d === 2 ? 4 : 3;
    pastTemplates.forEach((tpl, idx) => {
      const done = idx < countDone;
      const id = `demo-t-${d}-${idx}`;
      tasks.push({
        id,
        dailyPlanId: null,
        taskDate: dateStr,
        title: tpl.title,
        category: tpl.category,
        priority: idx === 0 ? 'Must do' : idx < 3 ? 'Should do' : 'Optional',
        estimatedMinutes: idx === 1 ? 35 : 20,
        preferredTime: 'Evening',
        completed: done,
        completedAt: done ? `${dateStr}T20:0${idx}:00.000Z` : null,
        xpAwarded: done,
        postponedCount: 0,
        sortOrder: idx,
        source: 'routine',
        linkedQuestId: tpl.questId,
        notes: 'Demo sample record',
        createdAt: `${dateStr}T08:00:00.000Z`,
        updatedAt: `${dateStr}T20:00:00.000Z`,
      });
      if (done) {
        xpEvents.push({
          id: `xp-${id}`,
          taskId: id,
          taskTitle: tpl.title,
          taskDate: dateStr,
          category: tpl.category,
          amount: 1,
          awardedAt: `${dateStr}T20:0${idx}:00.000Z`,
        });
      }
    });
  }

  // Today's checklist (interactive)
  const todayTasks: Array<Omit<Task, 'createdAt' | 'updatedAt'>> = [
    {
      id: 'demo-today-1',
      dailyPlanId: null,
      taskDate: today,
      title: 'Japanese particle grammar drill (20 min)',
      category: 'Learning',
      priority: 'Must do',
      estimatedMinutes: 20,
      preferredTime: 'Evening',
      completed: false,
      completedAt: null,
      xpAwarded: false,
      postponedCount: 0,
      sortOrder: 0,
      source: 'routine',
      linkedQuestId: 'demo-q-jlpt',
      notes: 'Linked to Main Quest: Clear JLPT N5',
    },
    {
      id: 'demo-today-2',
      dailyPlanId: null,
      taskDate: today,
      title: 'Solve 1 sliding window DSA problem',
      category: 'Learning',
      priority: 'Must do',
      estimatedMinutes: 35,
      preferredTime: 'Evening',
      completed: false,
      completedAt: null,
      xpAwarded: false,
      postponedCount: 0,
      sortOrder: 1,
      source: 'routine',
      linkedQuestId: 'demo-q-dsa',
      notes: 'Write brief complexity takeaway after solving.',
    },
    {
      id: 'demo-today-3',
      dailyPlanId: null,
      taskDate: today,
      title: 'Shortlist 3 internship roles',
      category: 'Career',
      priority: 'Should do',
      estimatedMinutes: 25,
      preferredTime: null,
      completed: false,
      completedAt: null,
      xpAwarded: false,
      postponedCount: 0,
      sortOrder: 2,
      source: 'manual',
      linkedQuestId: 'demo-q-intern',
      notes: 'Side quest progress',
    },
    {
      id: 'demo-today-4',
      dailyPlanId: null,
      taskDate: today,
      title: 'Evening walk & light mobility',
      category: 'Recovery',
      priority: 'Optional',
      estimatedMinutes: 20,
      preferredTime: 'Evening',
      completed: false,
      completedAt: null,
      xpAwarded: false,
      postponedCount: 0,
      sortOrder: 3,
      source: 'routine',
      linkedQuestId: null,
      notes: 'Keep it relaxed.',
    },
  ];
  todayTasks.forEach((t) => tasks.push({ ...t, createdAt: now, updatedAt: now }));

  const wellbeingEntries: WellbeingEntry[] = [
    {
      id: 'demo-wb-1',
      date: addDays(today, -4),
      entrySource: 'self_reported',
      sleepHours: 7.2,
      sleepQuality: 4,
      energyLevel: 4,
      mood: 'good',
      recoveryRoutineDone: true,
      movementDone: true,
      movementNotes: '25 min brisk walk',
      hydrationLiters: 2.1,
      notes: 'Steady day after classes.',
      createdAt: addDays(today, -4) + 'T21:00:00.000Z',
      updatedAt: addDays(today, -4) + 'T21:00:00.000Z',
    },
    {
      id: 'demo-wb-2',
      date: addDays(today, -2),
      entrySource: 'self_reported',
      sleepHours: 6.4,
      sleepQuality: 3,
      energyLevel: 3,
      mood: 'okay',
      recoveryRoutineDone: false,
      movementDone: true,
      movementNotes: 'Short afternoon walk',
      hydrationLiters: 1.7,
      notes: 'Slightly tired, trimmed evening list.',
      createdAt: addDays(today, -2) + 'T21:00:00.000Z',
      updatedAt: addDays(today, -2) + 'T21:00:00.000Z',
    },
    {
      id: 'demo-wb-3',
      date: addDays(today, -1),
      entrySource: 'self_reported',
      sleepHours: 7.8,
      sleepQuality: 5,
      energyLevel: 4,
      mood: 'great',
      recoveryRoutineDone: true,
      movementDone: true,
      movementNotes: 'Evening walk + shoulder mobility',
      hydrationLiters: 2.4,
      notes: 'Well rested and focused.',
      createdAt: addDays(today, -1) + 'T21:00:00.000Z',
      updatedAt: addDays(today, -1) + 'T21:00:00.000Z',
    },
  ];

  return { profile, quests, routines, habits, tasks, xpEvents, wellbeingEntries };
}
