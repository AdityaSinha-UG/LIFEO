import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccountabilityInsight,
  Achievement,
  AppBackupPayload,
  CommandLogItem,
  DailyPlan,
  DailyReview,
  Habit,
  LevelProgress,
  NavSection,
  PlayerProfile,
  ProposedAction,
  Quest,
  Routine,
  Task,
  TaskCategory,
  TaskPriority,
  WellbeingEntry,
  XPEvent,
} from '../types';
import {
  createDefaultProfile,
  exportFullBackup,
  idbDelete,
  idbPut,
  idbReplaceStore,
  importFullBackup,
  loadAllStateFromDb,
  resetAllDbData,
} from '../db/indexedDb';
import {
  calculateLevelProgress,
  computeTotalXpFromEvents,
  createXpEventForTask,
  evaluateAchievements,
  hasTaskBeenAwardedXp,
} from '../engine/xpEngine';
import { computeAccountabilityInsights } from '../engine/accountabilityEngine';
import { ACCENT_THEMES } from '../theme/tokens';
import { generateId } from '../lib/validation';
import { toLocalDateString } from '../lib/date';
import { buildDemoDataset } from '../lib/demoData';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning' | 'xp' | 'error';
}

interface LifeOSContextValue {
  ready: boolean;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  selectedDate: string;
  setSelectedDate: (d: string) => void;

  profile: PlayerProfile;
  quests: Quest[];
  routines: Routine[];
  habits: Habit[];
  tasks: Task[];
  dailyPlans: DailyPlan[];
  xpEvents: XPEvent[];
  wellbeingEntries: WellbeingEntry[];
  reviews: DailyReview[];
  commandLogs: CommandLogItem[];

  levelProgress: LevelProgress;
  achievements: Achievement[];
  accountabilityInsights: AccountabilityInsight[];

  levelUpEvent: { fromLevel: number; toLevel: number } | null;
  dismissLevelUp: () => void;

  commandModalOpen: boolean;
  commandModalMode: 'command' | 'edit_life' | 'onboarding';
  openCommandModal: (mode?: 'command' | 'edit_life' | 'onboarding') => void;
  closeCommandModal: () => void;

  toasts: ToastMessage[];
  pushToast: (msg: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  isItemNew: (id: string) => boolean;

  updateProfile: (patch: Partial<PlayerProfile>) => Promise<void>;
  completeOnboarding: () => Promise<void>;

  addTask: (input: {
    taskDate: string;
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    estimatedMinutes: number;
    preferredTime?: string | null;
    linkedQuestId?: string | null;
    notes?: string;
    source?: Task['source'];
  }) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  toggleTaskComplete: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  rescheduleTask: (taskId: string, nextDate: string, incrementPostpone?: boolean) => Promise<void>;
  rescheduleUnfinishedToToday: () => Promise<number>;
  addRoutineTasksForDate: (dateStr: string) => Promise<number>;

  addQuest: (input: Omit<Quest, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Quest>;
  updateQuest: (id: string, patch: Partial<Quest>) => Promise<void>;
  deleteQuest: (id: string) => Promise<void>;
  toggleMilestone: (questId: string, milestoneId: string) => Promise<void>;

  addRoutine: (input: Omit<Routine, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Routine>;
  updateRoutine: (id: string, patch: Partial<Routine>) => Promise<void>;
  deleteRoutine: (id: string) => Promise<void>;

  addHabit: (input: Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'completedDates'>) => Promise<Habit>;
  toggleHabitForDate: (habitId: string, dateStr: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;

  saveWellbeingEntry: (entry: Omit<WellbeingEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<WellbeingEntry>;
  deleteWellbeingEntry: (id: string) => Promise<void>;

  saveCommandLog: (log: CommandLogItem) => Promise<void>;
  applyProposedActions: (actions: ProposedAction[]) => Promise<string[]>;

  exportBackupJson: () => Promise<string>;
  importBackupJson: (jsonText: string) => Promise<void>;
  loadDemoMode: () => Promise<void>;
  exitDemoAndReset: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

export function LifeOSProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedDate, setSelectedDate] = useState<string>(toLocalDateString());

  const [profile, setProfile] = useState<PlayerProfile>(createDefaultProfile);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dailyPlans, setDailyPlans] = useState<DailyPlan[]>([]);
  const [xpEvents, setXpEvents] = useState<XPEvent[]>([]);
  const [wellbeingEntries, setWellbeingEntries] = useState<WellbeingEntry[]>([]);
  const [reviews, setReviews] = useState<DailyReview[]>([]);
  const [commandLogs, setCommandLogs] = useState<CommandLogItem[]>([]);

  const [levelUpEvent, setLevelUpEvent] = useState<{ fromLevel: number; toLevel: number } | null>(null);
  const [commandModalOpen, setCommandModalOpen] = useState(false);
  const [commandModalMode, setCommandModalMode] = useState<'command' | 'edit_life' | 'onboarding'>('command');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [newItemIds, setNewItemIds] = useState<Record<string, number>>({});

  const NEW_BADGE_TTL_MS = 90_000;

  const markItemNew = useCallback((id: string) => {
    setNewItemIds((prev) => ({ ...prev, [id]: Date.now() + NEW_BADGE_TTL_MS }));
  }, []);

  const clearItemNew = useCallback((id: string) => {
    setNewItemIds((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }, []);

  const isItemNew = useCallback(
    (id: string) => {
      const expiresAt = newItemIds[id];
      return typeof expiresAt === 'number' && expiresAt > Date.now();
    },
    [newItemIds]
  );

  useEffect(() => {
    const ids = Object.keys(newItemIds);
    if (ids.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNewItemIds((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [k, exp] of Object.entries(prev)) {
          if (exp > now) next[k] = exp;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [newItemIds]);

  const pushToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...msg, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate from IndexedDB on boot
  useEffect(() => {
    let mounted = true;
    loadAllStateFromDb()
      .then((data) => {
        if (!mounted) return;
        setProfile(data.profile);
        setQuests(data.quests);
        setRoutines(data.routines);
        setHabits(data.habits);
        setTasks(data.tasks);
        setDailyPlans(data.dailyPlans);
        setXpEvents(data.xpEvents);
        setWellbeingEntries(data.wellbeingEntries);
        setReviews(data.reviews);
        setCommandLogs(data.commandLogs);
        setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Apply dynamic CSS accent variables whenever accent theme changes
  useEffect(() => {
    const palette = ACCENT_THEMES[profile.accentTheme] ?? ACCENT_THEMES.lime;
    const root = document.documentElement;
    root.style.setProperty('--accent', palette.primary);
    root.style.setProperty('--accent-hover', palette.primaryHover);
    root.style.setProperty('--accent-muted', palette.primaryMuted);
    root.style.setProperty('--accent-border', palette.primaryBorder);
    root.style.setProperty('--accent-on', palette.onPrimary);
    root.style.setProperty('--accent-glow', palette.glow);
  }, [profile.accentTheme]);

  const totalXp = useMemo(() => computeTotalXpFromEvents(xpEvents), [xpEvents]);
  const levelProgress = useMemo(
    () => calculateLevelProgress(totalXp, profile.xpConfig),
    [totalXp, profile.xpConfig]
  );

  const achievements = useMemo(
    () =>
      evaluateAchievements({
        totalXp,
        level: levelProgress.level,
        tasks,
        quests,
        wellbeingEntries,
      }),
    [totalXp, levelProgress.level, tasks, quests, wellbeingEntries]
  );

  const accountabilityInsights = useMemo(
    () => computeAccountabilityInsights({ tasks, quests }),
    [tasks, quests]
  );

  const updateProfile = useCallback(
    async (patch: Partial<PlayerProfile>) => {
      setProfile((prev) => {
        const next: PlayerProfile = {
          ...prev,
          ...patch,
          id: 'player-profile',
          updatedAt: new Date().toISOString(),
        };
        void idbPut('meta', next);
        return next;
      });
    },
    []
  );

  const completeOnboarding = useCallback(async () => {
    await updateProfile({ onboardingCompleted: true });
    pushToast({ title: 'Setup complete', detail: 'Welcome to LIFEO.', tone: 'success' });
  }, [updateProfile, pushToast]);

  const addTask: LifeOSContextValue['addTask'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const dateCount = tasks.filter((t) => t.taskDate === input.taskDate).length;
      const newTask: Task = {
        id: generateId('task'),
        dailyPlanId: null,
        taskDate: input.taskDate,
        title: input.title.trim(),
        category: input.category,
        priority: input.priority,
        estimatedMinutes: Math.max(5, Math.min(240, Math.round(input.estimatedMinutes || 25))),
        preferredTime: input.preferredTime ?? null,
        completed: false,
        completedAt: null,
        xpAwarded: false,
        postponedCount: 0,
        sortOrder: dateCount,
        source: input.source ?? 'manual',
        linkedQuestId: input.linkedQuestId ?? null,
        notes: input.notes?.trim() ?? '',
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [...prev, newTask]);
      await idbPut('tasks', newTask);
      markItemNew(newTask.id);
      pushToast({
        title: `Newly added: ${newTask.title}`,
        detail: `Daily Quests • ${newTask.taskDate}`,
        tone: 'success',
      });
      return newTask;
    },
    [tasks, markItemNew, pushToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>) => {
      const now = new Date().toISOString();
      let updated: Task | null = null;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          updated = { ...t, ...patch, updatedAt: now };
          return updated;
        })
      );
      if (updated) {
        const saved = updated as Task;
        await idbPut('tasks', saved);
        clearItemNew(id);
        pushToast({
          title: `Updated: ${saved.title}`,
          detail: 'Daily Quests',
          tone: 'info',
        });
      }
    },
    [clearItemNew, pushToast]
  );

  const toggleTaskComplete = useCallback(
    async (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextCompleted = !target.completed;
      const now = new Date().toISOString();

      let awardXp = false;
      let nextXpEvents = xpEvents;
      const prevLevel = calculateLevelProgress(
        computeTotalXpFromEvents(xpEvents),
        profile.xpConfig
      ).level;

      // Strict idempotency: never award XP twice for the same task
      if (nextCompleted && !target.xpAwarded && !hasTaskBeenAwardedXp(taskId, xpEvents)) {
        awardXp = true;
        const ev = createXpEventForTask(target, profile.xpConfig);
        nextXpEvents = [...xpEvents, ev];
        setXpEvents(nextXpEvents);
        await idbPut('xpEvents', ev);
      }

      const updated: Task = {
        ...target,
        completed: nextCompleted,
        completedAt: nextCompleted ? now : null,
        xpAwarded: target.xpAwarded || awardXp,
        updatedAt: now,
      };

      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      await idbPut('tasks', updated);

      if (awardXp) {
        const nextLevel = calculateLevelProgress(
          computeTotalXpFromEvents(nextXpEvents),
          profile.xpConfig
        ).level;
        const gain = Math.max(1, Math.round(profile.xpConfig.xpPerTask || 1));
        pushToast({
          title: `+${gain} XP`,
          detail: target.title,
          tone: 'xp',
        });
        if (nextLevel > prevLevel) {
          setLevelUpEvent({ fromLevel: prevLevel, toLevel: nextLevel });
        }
      }
    },
    [tasks, xpEvents, profile.xpConfig, pushToast]
  );

  const deleteTask = useCallback(async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await idbDelete('tasks', taskId);
  }, []);

  const rescheduleTask = useCallback(
    async (taskId: string, nextDate: string, incrementPostpone = true) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const updated: Task = {
        ...target,
        taskDate: nextDate,
        completed: false,
        completedAt: null,
        postponedCount: incrementPostpone ? target.postponedCount + 1 : target.postponedCount,
        updatedAt: new Date().toISOString(),
      };
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      await idbPut('tasks', updated);
      pushToast({ title: 'Task rescheduled', detail: `Moved to ${nextDate}`, tone: 'info' });
    },
    [tasks, pushToast]
  );

  const rescheduleUnfinishedToToday = useCallback(async () => {
    const today = toLocalDateString();
    const unfinished = tasks.filter((t) => !t.completed && t.taskDate < today);
    if (unfinished.length === 0) return 0;
    const now = new Date().toISOString();
    const updatedIds = new Set(unfinished.map((t) => t.id));
    const nextTasks = tasks.map((t) =>
      updatedIds.has(t.id)
        ? { ...t, taskDate: today, postponedCount: t.postponedCount + 1, updatedAt: now }
        : t
    );
    setTasks(nextTasks);
    for (const t of nextTasks) {
      if (updatedIds.has(t.id)) {
        await idbPut('tasks', t);
      }
    }
    pushToast({
      title: `Moved ${unfinished.length} task${unfinished.length === 1 ? '' : 's'} to today`,
      tone: 'success',
    });
    return unfinished.length;
  }, [tasks, pushToast]);

  const addRoutineTasksForDate = useCallback(
    async (dateStr: string) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const weekday = new Date(y, m - 1, d).getDay();
      const existingTitles = new Set(
        tasks.filter((t) => t.taskDate === dateStr).map((t) => t.title.toLowerCase())
      );
      const eligible = routines.filter(
        (r) =>
          r.active &&
          r.daysOfWeek.includes(weekday) &&
          !existingTitles.has(r.title.toLowerCase())
      );
      for (const r of eligible) {
        await addTask({
          taskDate: dateStr,
          title: r.title,
          category: r.category,
          priority: 'Should do',
          estimatedMinutes: r.estimatedMinutes,
          preferredTime: r.preferredTime,
          linkedQuestId: r.linkedQuestId ?? null,
          notes: r.notes || 'Added from recurring routine.',
          source: 'routine',
        });
      }
      if (eligible.length > 0) {
        pushToast({
          title: `Loaded ${eligible.length} routine task${eligible.length === 1 ? '' : 's'}`,
          tone: 'success',
        });
      } else {
        pushToast({
          title: 'All active routines already added for this date',
          tone: 'info',
        });
      }
      return eligible.length;
    },
    [routines, tasks, addTask, pushToast]
  );

  const addQuest: LifeOSContextValue['addQuest'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const quest: Quest = {
        ...input,
        id: generateId('quest'),
        createdAt: now,
        updatedAt: now,
      };
      setQuests((prev) => [quest, ...prev]);
      await idbPut('quests', quest);
      markItemNew(quest.id);
      pushToast({
        title: `Newly added: ${quest.title}`,
        detail: quest.questType === 'main' ? 'Main Goals' : 'Side Quests',
        tone: 'success',
      });
      return quest;
    },
    [markItemNew, pushToast]
  );

  const updateQuest = useCallback(
    async (id: string, patch: Partial<Quest>) => {
      const now = new Date().toISOString();
      let updated: Quest | null = null;
      setQuests((prev) =>
        prev.map((q) => {
          if (q.id !== id) return q;
          updated = { ...q, ...patch, updatedAt: now };
          return updated;
        })
      );
      if (updated) {
        const saved = updated as Quest;
        await idbPut('quests', saved);
        clearItemNew(id);
        pushToast({
          title: `Updated: ${saved.title}`,
          detail: saved.questType === 'main' ? 'Main Goals' : 'Side Quests',
          tone: 'info',
        });
      }
    },
    [clearItemNew, pushToast]
  );

  const deleteQuest = useCallback(async (id: string) => {
    setQuests((prev) => prev.filter((q) => q.id !== id));
    await idbDelete('quests', id);
  }, []);

  const toggleMilestone = useCallback(
    async (questId: string, milestoneId: string) => {
      const target = quests.find((q) => q.id === questId);
      if (!target) return;
      const now = new Date().toISOString();
      const milestones = target.milestones.map((m) =>
        m.id === milestoneId
          ? { ...m, completed: !m.completed, completed_at: !m.completed ? now : null }
          : m
      );
      const allDone = milestones.length > 0 && milestones.every((m) => m.completed);
      await updateQuest(questId, {
        milestones,
        status: allDone ? 'completed' : target.status === 'completed' ? 'active' : target.status,
      });
    },
    [quests, updateQuest]
  );

  const addRoutine: LifeOSContextValue['addRoutine'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const routine: Routine = {
        ...input,
        id: generateId('routine'),
        createdAt: now,
        updatedAt: now,
      };
      setRoutines((prev) => [...prev, routine]);
      await idbPut('routines', routine);
      markItemNew(routine.id);
      pushToast({
        title: `Newly added: ${routine.title}`,
        detail: 'Daily Quests • Routine',
        tone: 'success',
      });
      return routine;
    },
    [markItemNew, pushToast]
  );

  const updateRoutine = useCallback(
    async (id: string, patch: Partial<Routine>) => {
      const now = new Date().toISOString();
      let updated: Routine | null = null;
      setRoutines((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          updated = { ...r, ...patch, updatedAt: now };
          return updated;
        })
      );
      if (updated) {
        const saved = updated as Routine;
        await idbPut('routines', saved);
        clearItemNew(id);
        pushToast({
          title: `Updated: ${saved.title}`,
          detail: 'Daily Quests • Routine',
          tone: 'info',
        });
      }
    },
    [clearItemNew, pushToast]
  );

  const deleteRoutine = useCallback(async (id: string) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
    await idbDelete('routines', id);
  }, []);

  const addHabit: LifeOSContextValue['addHabit'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const habit: Habit = {
        ...input,
        id: generateId('habit'),
        completedDates: [],
        createdAt: now,
        updatedAt: now,
      };
      setHabits((prev) => [...prev, habit]);
      await idbPut('habits', habit);
      markItemNew(habit.id);
      pushToast({
        title: `Newly added: ${habit.title}`,
        detail: 'Daily Quests • Habit',
        tone: 'success',
      });
      return habit;
    },
    [markItemNew, pushToast]
  );

  const toggleHabitForDate = useCallback(
    async (habitId: string, dateStr: string) => {
      const target = habits.find((h) => h.id === habitId);
      if (!target) return;
      const exists = target.completedDates.includes(dateStr);
      const completedDates = exists
        ? target.completedDates.filter((d) => d !== dateStr)
        : [...target.completedDates, dateStr].sort();
      const updated: Habit = { ...target, completedDates, updatedAt: new Date().toISOString() };
      setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)));
      await idbPut('habits', updated);
    },
    [habits]
  );

  const deleteHabit = useCallback(async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    await idbDelete('habits', habitId);
  }, []);

  const saveWellbeingEntry: LifeOSContextValue['saveWellbeingEntry'] = useCallback(
    async (entry) => {
      const now = new Date().toISOString();
      const saved: WellbeingEntry = {
        ...entry,
        id: entry.id ?? generateId('wb'),
        createdAt: entry.id
          ? wellbeingEntries.find((e) => e.id === entry.id)?.createdAt ?? now
          : now,
        updatedAt: now,
      };
      setWellbeingEntries((prev) => {
        const exists = prev.some((e) => e.id === saved.id);
        return exists
          ? prev.map((e) => (e.id === saved.id ? saved : e))
          : [saved, ...prev];
      });
      await idbPut('wellbeingEntries', saved);
      pushToast({ title: 'Wellbeing entry saved', tone: 'success' });
      return saved;
    },
    [wellbeingEntries, pushToast]
  );

  const deleteWellbeingEntry = useCallback(async (id: string) => {
    setWellbeingEntries((prev) => prev.filter((e) => e.id !== id));
    await idbDelete('wellbeingEntries', id);
  }, []);

  const saveCommandLog = useCallback(async (log: CommandLogItem) => {
    setCommandLogs((prev) => [log, ...prev].slice(0, 40));
    await idbPut('commandLogs', log);
  }, []);

  const applyProposedActions = useCallback(
    async (actions: ProposedAction[]): Promise<string[]> => {
      const confirmations: string[] = [];
      const selected = actions.filter((a) => a.selected);
      for (const act of selected) {
        const p = act.payload;
        if (act.type === 'update_profile') {
          await updateProfile(p as Partial<PlayerProfile>);
          confirmations.push('Updated: Schedule preferences.');
        } else if (act.type === 'create_routine') {
          const r = await addRoutine({
            title: String(p.title ?? 'Routine'),
            category: (p.category as TaskCategory) ?? 'Personal',
            preferredTime: (p.preferredTime as string | null) ?? null,
            estimatedMinutes: Number(p.estimatedMinutes ?? 25),
            daysOfWeek: Array.isArray(p.daysOfWeek) ? (p.daysOfWeek as number[]) : [0, 1, 2, 3, 4, 5, 6],
            active: true,
            notes: String(p.notes ?? ''),
            linkedQuestId: (p.linkedQuestId as string | null) ?? null,
          });
          confirmations.push(`Newly added: ${r.title}`);
        } else if (act.type === 'update_routine' && act.targetId) {
          await updateRoutine(act.targetId, p as Partial<Routine>);
          const match = routines.find((r) => r.id === act.targetId);
          confirmations.push(`Updated: ${match?.title ?? 'Routine'}`);
        } else if (act.type === 'create_quest') {
          const q = await addQuest({
            questType: p.questType === 'side' ? 'side' : 'main',
            title: String(p.title ?? 'New Quest'),
            description: String(p.description ?? ''),
            category: (p.category as TaskCategory) ?? 'Learning',
            priority: (p.priority as TaskPriority) ?? 'Should do',
            startDate: toLocalDateString(),
            targetDate: null,
            status: 'active',
            progressNotes: '',
            milestones: Array.isArray(p.milestones) ? (p.milestones as Quest['milestones']) : [],
          });
          confirmations.push(`Newly added: ${q.title}`);
        } else if (act.type === 'update_quest' && act.targetId) {
          await updateQuest(act.targetId, p as Partial<Quest>);
          const match = quests.find((q) => q.id === act.targetId);
          confirmations.push(`Updated: ${match?.title ?? 'Quest'}`);
        } else if (act.type === 'create_habit') {
          const h = await addHabit({
            title: String(p.title ?? 'Habit'),
            category: (p.category as TaskCategory) ?? 'Personal',
            frequency: 'daily',
            active: true,
            notes: String(p.notes ?? ''),
          });
          confirmations.push(`Newly added: ${h.title}`);
        } else if (act.type === 'create_task') {
          const t = await addTask({
            taskDate: String(p.taskDate ?? selectedDate),
            title: String(p.title ?? 'Task'),
            category: (p.category as TaskCategory) ?? 'Personal',
            priority: (p.priority as TaskPriority) ?? 'Should do',
            estimatedMinutes: Number(p.estimatedMinutes ?? 25),
            preferredTime: (p.preferredTime as string | null) ?? null,
            notes: String(p.notes ?? ''),
            source: 'command',
          });
          confirmations.push(`Newly added: ${t.title}`);
        }
      }
      return confirmations;
    },
    [updateProfile, addRoutine, updateRoutine, addQuest, updateQuest, addHabit, addTask, selectedDate, routines, quests]
  );

  const exportBackupJson = useCallback(async () => {
    const payload = await exportFullBackup();
    return JSON.stringify(payload, null, 2);
  }, []);

  const importBackupJson = useCallback(
    async (jsonText: string) => {
      const parsed = JSON.parse(jsonText) as AppBackupPayload;
      const hydrated = await importFullBackup(parsed);
      setProfile(hydrated.profile);
      setQuests(hydrated.quests);
      setRoutines(hydrated.routines);
      setHabits(hydrated.habits);
      setTasks(hydrated.tasks);
      setDailyPlans(hydrated.dailyPlans);
      setXpEvents(hydrated.xpEvents);
      setWellbeingEntries(hydrated.wellbeingEntries);
      setReviews(hydrated.reviews);
      setCommandLogs(hydrated.commandLogs);
      pushToast({ title: 'Backup restored', detail: 'All local records loaded.', tone: 'success' });
    },
    [pushToast]
  );

  const loadDemoMode = useCallback(async () => {
    const demo = buildDemoDataset();
    await Promise.all([
      idbPut('meta', demo.profile),
      idbReplaceStore('quests', demo.quests),
      idbReplaceStore('routines', demo.routines),
      idbReplaceStore('habits', demo.habits),
      idbReplaceStore('tasks', demo.tasks),
      idbReplaceStore('dailyPlans', []),
      idbReplaceStore('xpEvents', demo.xpEvents),
      idbReplaceStore('wellbeingEntries', demo.wellbeingEntries),
      idbReplaceStore('reviews', []),
      idbReplaceStore('commandLogs', []),
    ]);
    setProfile(demo.profile);
    setQuests(demo.quests);
    setRoutines(demo.routines);
    setHabits(demo.habits);
    setTasks(demo.tasks);
    setDailyPlans([]);
    setXpEvents(demo.xpEvents);
    setWellbeingEntries(demo.wellbeingEntries);
    setReviews([]);
    setCommandLogs([]);
    setActiveSection('home');
    pushToast({
      title: 'Demo Mode loaded',
      detail: 'Sample data is clearly labeled and can be reset anytime in Settings.',
      tone: 'info',
    });
  }, [pushToast]);

  const resetAllData = useCallback(async () => {
    const fresh = await resetAllDbData();
    setProfile(fresh.profile);
    setQuests([]);
    setRoutines([]);
    setHabits([]);
    setTasks([]);
    setDailyPlans([]);
    setXpEvents([]);
    setWellbeingEntries([]);
    setReviews([]);
    setCommandLogs([]);
    setActiveSection('home');
    pushToast({ title: 'Application reset', detail: 'All local data cleared.', tone: 'info' });
  }, [pushToast]);

  const exitDemoAndReset = resetAllData;

  const openCommandModal = useCallback((mode: 'command' | 'edit_life' | 'onboarding' = 'command') => {
    setCommandModalMode(mode);
    setCommandModalOpen(true);
  }, []);

  const closeCommandModal = useCallback(() => setCommandModalOpen(false), []);

  const value: LifeOSContextValue = {
    ready,
    activeSection,
    setActiveSection,
    selectedDate,
    setSelectedDate,
    profile,
    quests,
    routines,
    habits,
    tasks,
    dailyPlans,
    xpEvents,
    wellbeingEntries,
    reviews,
    commandLogs,
    levelProgress,
    achievements,
    accountabilityInsights,
    levelUpEvent,
    dismissLevelUp: () => setLevelUpEvent(null),
    commandModalOpen,
    commandModalMode,
    openCommandModal,
    closeCommandModal,
    toasts,
    pushToast,
    dismissToast,
    isItemNew,
    updateProfile,
    completeOnboarding,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    rescheduleTask,
    rescheduleUnfinishedToToday,
    addRoutineTasksForDate,
    addQuest,
    updateQuest,
    deleteQuest,
    toggleMilestone,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    addHabit,
    toggleHabitForDate,
    deleteHabit,
    saveWellbeingEntry,
    deleteWellbeingEntry,
    saveCommandLog,
    applyProposedActions,
    exportBackupJson,
    importBackupJson,
    loadDemoMode,
    exitDemoAndReset,
    resetAllData,
  };

  return <LifeOSContext.Provider value={value}>{children}</LifeOSContext.Provider>;
}

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used inside LifeOSProvider');
  return ctx;
}
