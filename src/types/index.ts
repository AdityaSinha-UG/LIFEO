export type TaskCategory =
  | 'Health'
  | 'College'
  | 'Learning'
  | 'Personal'
  | 'Projects'
  | 'Recovery'
  | 'Nutrition'
  | 'Career';

export const TASK_CATEGORIES: TaskCategory[] = [
  'Learning',
  'Projects',
  'College',
  'Career',
  'Health',
  'Recovery',
  'Nutrition',
  'Personal',
];

export type TaskPriority = 'Must do' | 'Should do' | 'Optional';
export const TASK_PRIORITIES: TaskPriority[] = ['Must do', 'Should do', 'Optional'];

export type AccentThemeKey = 'lime' | 'emerald' | 'cyan' | 'amber' | 'violet';
export type NavSection =
  | 'home'
  | 'calendar'
  | 'quests'
  | 'notes'
  | 'progress'
  | 'wellbeing'
  | 'profile';

export type FitnessLevel = 'beginner' | 'light' | 'moderate' | 'active';
export type StressLevel = 'low' | 'moderate' | 'high';

export interface WeekdaySchedule {
  dayOfWeek: number; // 0=Sun..6=Sat
  hasCommitment: boolean;
  commitmentLabel: string; // e.g., "College", "Work", "Free Day"
  busyStart: string; // HH:MM
  busyEnd: string;   // HH:MM
}

export interface UserSurvey {
  // Basic optional health & profile
  ageGroup?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  fitnessLevel: FitnessLevel;
  personalGoals: string[]; // e.g. ["Learning & Academics", "Consistent Movement", "Better Sleep", "Career / Projects"]
  healthConcerns: string[]; // e.g. ["Low energy", "Irregular sleep", "High stress"]
  // Sleep, stress, energy & habits
  typicalSleepHours: number;
  stressLevel: StressLevel;
  baselineEnergy: EnergyLevel;
  currentHabits: string[];
  // Optional private medical / physical limitations (never diagnosed)
  medicalConditions: string;
  physicalLimitations: string;
  // Schedule preferences
  wakeTime: string;  // HH:MM
  sleepTime: string; // HH:MM
  preferredFocusWindow: 'Morning' | 'Afternoon' | 'Evening' | 'Flexible';
  weekdaySchedules: WeekdaySchedule[];
  completedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  category: TaskCategory;
  notes: string;
  isBusyBlock?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleConflict {
  id: string;
  date: string;
  firstTitle: string;
  secondTitle: string;
  overlapWindow: string;
  reason: string;
}

export interface NoteEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  kind: 'note' | 'journal';
  promptUsed?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
  category: TaskCategory;
}

export interface XPConfig {
  xpPerTask: number;        // Default: 1
  baseThreshold: number;    // Default: 15 (Level 1 -> 2 requires 15 XP)
  thresholdStep: number;    // Default: 5  (then +20, +25, +30, ...)
}

export const DEFAULT_XP_CONFIG: XPConfig = {
  xpPerTask: 1,
  baseThreshold: 15,
  thresholdStep: 5,
};

export interface PlayerProfile {
  id: string;
  username: string;
  title: string;
  avatarId: string;
  accentTheme: AccentThemeKey;
  onboardingCompleted: boolean;
  scheduleSummary: string;
  usualScheduleStart: string;
  usualScheduleEnd: string;
  preferredFocusWindow: 'Morning' | 'Afternoon' | 'Evening' | 'Flexible';
  sleepTargetHours: number;
  dailyStudyTargetMinutes: number;
  exerciseRestrictions: string;
  notificationsEnabled: boolean;
  dailyReminderTime: string;
  xpConfig: XPConfig;
  survey?: UserSurvey;
  createdAt: string;
  updatedAt: string;
}

export type QuestType = 'main' | 'side';
export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  completed_at?: string | null;
  estimated_minutes?: number;
}

export interface Quest {
  id: string;
  questType: QuestType;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  startDate: string;
  targetDate: string | null;
  status: GoalStatus;
  progressNotes: string;
  milestones: GoalMilestone[];
  createdAt: string;
  updatedAt: string;
}

export interface Routine {
  id: string;
  title: string;
  category: TaskCategory;
  preferredTime: string | null; // e.g. "Evening", "19:30", or null
  estimatedMinutes: number;
  daysOfWeek: number[]; // 0=Sun..6=Sat
  active: boolean;
  notes: string;
  linkedQuestId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: TaskCategory;
  frequency: 'daily' | 'weekdays' | 'weekends' | 'weekly';
  completedDates: string[]; // YYYY-MM-DD
  active: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type EnergyLevel = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  dailyPlanId: string | null;
  taskDate: string; // YYYY-MM-DD
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  preferredTime: string | null; // optional label (Morning/Evening)
  startTime?: string | null;    // optional HH:MM for calendar slot
  endTime?: string | null;      // optional HH:MM for calendar slot
  completed: boolean;
  completedAt: string | null;
  xpAwarded: boolean; // strict idempotency flag
  postponedCount: number;
  sortOrder: number;
  source: 'manual' | 'command' | 'routine' | 'carried' | 'planner';
  linkedQuestId: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyPlan {
  id: string;
  planDate: string;
  status: 'draft' | 'approved';
  scheduleNotes: string;
  deadlines: string;
  appointments: string;
  additionalPriorities: string;
  energyLevel: EnergyLevel;
  insight: string;
  reasoning: string;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface XPEvent {
  id: string;
  taskId: string;
  taskTitle: string;
  taskDate: string;
  category: TaskCategory;
  amount: number;
  awardedAt: string;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  xpIntoCurrentLevel: number;
  xpRequiredForNextLevel: number;
  progressPercent: number;
  nextLevelAtTotalXp: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string | null;
  conditionLabel: string;
}

export interface DailyReview {
  id: string;
  reviewDate: string;
  completedSummary: string;
  postponedSummary: string;
  workloadManageable: string;
  wentWell: string;
  changeTomorrow: string;
  aiReview: string;
  createdAt: string;
  updatedAt: string;
}

export interface WellbeingEntry {
  id: string;
  date: string; // YYYY-MM-DD
  entrySource: 'self_reported' | 'verified_medical';
  sleepHours: number | null;
  sleepQuality: number | null; // 1-5
  energyLevel: number | null;  // 1-5
  mood: 'great' | 'good' | 'okay' | 'low' | 'stressed' | null;
  recoveryRoutineDone: boolean;
  movementDone: boolean;
  movementNotes: string;
  hydrationLiters: number | null;
  notes: string;
  // Verified medical record fields (strictly optional & separate from lifestyle data)
  medicalProvider?: string;
  medicalRecordDate?: string;
  medicalMetricLabel?: string;
  medicalMetricValue?: string;
  medicalMetricUnit?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommandLogItem {
  id: string;
  input: string;
  status: 'pending' | 'applied' | 'cancelled' | 'clarification' | 'unsupported';
  summary: string;
  timestamp: string;
  proposedActions?: ProposedAction[];
}

export type ProposedActionType =
  | 'create_routine'
  | 'update_routine'
  | 'create_quest'
  | 'update_quest'
  | 'create_habit'
  | 'create_task'
  | 'update_task'
  | 'update_profile';

export interface ProposedAction {
  id: string;
  type: ProposedActionType;
  label: string;
  detail: string;
  targetId?: string;
  payload: Record<string, unknown>;
  selected: boolean;
}

export interface CommandParseResult {
  intent: 'onboarding' | 'edit_life' | 'add_task' | 'clarification' | 'unsupported';
  conciseResponse: string;
  actions: ProposedAction[];
  clarifyingQuestions: string[];
  limitationsNote?: string;
}

export interface AccountabilityInsight {
  id: string;
  severity: 'info' | 'nudge' | 'review';
  title: string;
  message: string;
  actionLabel?: string;
  actionType?: 'reschedule_unfinished' | 'review_workload' | 'open_quest' | 'open_planner';
  targetId?: string;
}

export interface PlannedTaskDraft {
  temp_id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimated_minutes: number;
  preferred_time: string | null;
  notes: string;
}

export interface PlannerQuestionsInput {
  planDate: string;
  collegeTimings: string;
  deadlines: string;
  appointments: string;
  additionalPriorities: string;
  energyLevel: EnergyLevel;
}

export interface GeneratedPlanResponse {
  ai_insight: string;
  ai_reasoning: string;
  tasks: PlannedTaskDraft[];
}

export interface AppBackupPayload {
  schemaVersion: 2;
  exportedAt: string;
  app: 'LIFEO' | 'LIFEOS 2.0';
  profile: PlayerProfile;
  quests: Quest[];
  routines: Routine[];
  habits: Habit[];
  tasks: Task[];
  dailyPlans: DailyPlan[];
  xpEvents: XPEvent[];
  wellbeingEntries: WellbeingEntry[];
  calendarEvents?: CalendarEvent[];
  notes?: NoteEntry[];
  reviews: DailyReview[];
  commandLogs: CommandLogItem[];
}
