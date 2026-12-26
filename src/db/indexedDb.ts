import {
  AppBackupPayload,
  CalendarEvent,
  CommandLogItem,
  DEFAULT_XP_CONFIG,
  DailyPlan,
  DailyReview,
  Habit,
  HomeworkItem,
  NoteEntry,
  PlayerProfile,
  Quest,
  Routine,
  Subject,
  Task,
  TimetableActivity,
  WellbeingEntry,
  XPEvent,
} from '../types';

const DB_NAME = 'lifeos_v2_db';
const DB_VERSION = 3;

export const STORE_NAMES = [
  'meta',
  'quests',
  'routines',
  'habits',
  'tasks',
  'dailyPlans',
  'xpEvents',
  'wellbeingEntries',
  'calendarEvents',
  'notes',
  'subjects',
  'timetableActivities',
  'homework',
  'reviews',
  'commandLogs',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORE_NAMES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });

  return dbPromise;
}

export function createDefaultProfile(): PlayerProfile {
  const now = new Date().toISOString();
  return {
    id: 'player-profile',
    username: 'Player One',
    title: 'Level 1 Operator',
    avatarId: 'custom-pfp',
    accentTheme: 'lime',
    onboardingCompleted: false,
    scheduleSummary: '',
    usualScheduleStart: '09:30',
    usualScheduleEnd: '17:30',
    preferredFocusWindow: 'Evening',
    sleepTargetHours: 7.5,
    dailyStudyTargetMinutes: 90,
    exerciseRestrictions: '',
    notificationsEnabled: false,
    dailyReminderTime: '21:00',
    xpConfig: { ...DEFAULT_XP_CONFIG },
    createdAt: now,
    updatedAt: now,
  };
}

export async function idbGetAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result ?? []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(id);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function idbPut<T extends { id: string }>(storeName: StoreName, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbDelete(storeName: StoreName, id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbReplaceStore<T extends { id: string }>(
  storeName: StoreName,
  items: T[]
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface HydratedState {
  profile: PlayerProfile;
  quests: Quest[];
  routines: Routine[];
  habits: Habit[];
  tasks: Task[];
  dailyPlans: DailyPlan[];
  xpEvents: XPEvent[];
  wellbeingEntries: WellbeingEntry[];
  calendarEvents: CalendarEvent[];
  notes: NoteEntry[];
  subjects: Subject[];
  timetableActivities: TimetableActivity[];
  homework: HomeworkItem[];
  reviews: DailyReview[];
  commandLogs: CommandLogItem[];
}

export async function loadAllStateFromDb(): Promise<HydratedState> {
  const [
    profile,
    quests,
    routines,
    habits,
    tasks,
    dailyPlans,
    xpEvents,
    wellbeingEntries,
    calendarEvents,
    notes,
    subjects,
    timetableActivities,
    homework,
    reviews,
    commandLogs,
  ] = await Promise.all([
    idbGet<PlayerProfile>('meta', 'player-profile'),
    idbGetAll<Quest>('quests'),
    idbGetAll<Routine>('routines'),
    idbGetAll<Habit>('habits'),
    idbGetAll<Task>('tasks'),
    idbGetAll<DailyPlan>('dailyPlans'),
    idbGetAll<XPEvent>('xpEvents'),
    idbGetAll<WellbeingEntry>('wellbeingEntries'),
    idbGetAll<CalendarEvent>('calendarEvents'),
    idbGetAll<NoteEntry>('notes'),
    idbGetAll<Subject>('subjects'),
    idbGetAll<TimetableActivity>('timetableActivities'),
    idbGetAll<HomeworkItem>('homework'),
    idbGetAll<DailyReview>('reviews'),
    idbGetAll<CommandLogItem>('commandLogs'),
  ]);

  return {
    profile: profile ?? createDefaultProfile(),
    quests,
    routines,
    habits,
    tasks,
    dailyPlans,
    xpEvents,
    wellbeingEntries,
    calendarEvents,
    notes: notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    subjects,
    timetableActivities: timetableActivities.sort((a, b) => a.startTime.localeCompare(b.startTime)),
    homework: homework.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    reviews,
    commandLogs: commandLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
  };
}

export async function exportFullBackup(): Promise<AppBackupPayload> {
  const state = await loadAllStateFromDb();
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    app: 'LIFEO',
    ...state,
  };
}

export async function importFullBackup(payload: AppBackupPayload): Promise<HydratedState> {
  if (!payload || (payload.app !== 'LIFEO' && payload.app !== 'LIFEOS 2.0') || !payload.profile) {
    throw new Error('Invalid LIFEO backup file.');
  }
  await Promise.all([
    idbPut('meta', { ...payload.profile, id: 'player-profile' }),
    idbReplaceStore('quests', Array.isArray(payload.quests) ? payload.quests : []),
    idbReplaceStore('routines', Array.isArray(payload.routines) ? payload.routines : []),
    idbReplaceStore('habits', Array.isArray(payload.habits) ? payload.habits : []),
    idbReplaceStore('tasks', Array.isArray(payload.tasks) ? payload.tasks : []),
    idbReplaceStore('dailyPlans', Array.isArray(payload.dailyPlans) ? payload.dailyPlans : []),
    idbReplaceStore('xpEvents', Array.isArray(payload.xpEvents) ? payload.xpEvents : []),
    idbReplaceStore('wellbeingEntries', Array.isArray(payload.wellbeingEntries) ? payload.wellbeingEntries : []),
    idbReplaceStore('calendarEvents', Array.isArray(payload.calendarEvents) ? payload.calendarEvents : []),
    idbReplaceStore('notes', Array.isArray(payload.notes) ? payload.notes : []),
    idbReplaceStore('subjects', Array.isArray(payload.subjects) ? payload.subjects : []),
    idbReplaceStore('timetableActivities', Array.isArray(payload.timetableActivities) ? payload.timetableActivities : []),
    idbReplaceStore('homework', Array.isArray(payload.homework) ? payload.homework : []),
    idbReplaceStore('reviews', Array.isArray(payload.reviews) ? payload.reviews : []),
    idbReplaceStore('commandLogs', Array.isArray(payload.commandLogs) ? payload.commandLogs : []),
  ]);
  return loadAllStateFromDb();
}

export async function resetAllDbData(): Promise<HydratedState> {
  await Promise.all(STORE_NAMES.map((name) => idbReplaceStore(name, [])));
  const fresh = createDefaultProfile();
  await idbPut('meta', fresh);
  return loadAllStateFromDb();
}
