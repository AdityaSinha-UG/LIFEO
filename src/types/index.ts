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
  | 'homework'
  | 'calendar'
  | 'quests'
  | 'notes'
  | 'progress'
  | 'wellbeing'
  | 'profile';

export interface Subject {
  id: string;
  name: string;
  code?: string;
  color: string;
  createdAt: string;
}

export type ActivityKind = 'fixed' | 'actionable';

export interface TimetableActivity {
  id: string;
  title: string;
  kind: ActivityKind; // 'fixed' commitments vs 'actionable' checklist items
  category: TaskCategory;
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  daysOfWeek: number[]; // 0=Sun..6=Sat
  xpReward: number;     // 0 for fixed commitments, 1+ for actionable
  reminderEnabled: boolean;
  notes: string;
  subjectId?: string | null;
  completedDates: string[]; // YYYY-MM-DD for daily completion
  xpAwardedDates: string[]; // strict idempotency per date
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type HomeworkDifficulty = 'easy' | 'medium' | 'hard';

export interface HomeworkXpConfig {
  easy: number;   // default: 2
  medium: number; // default: 2
  hard: number;   // default: 3
}

export const DEFAULT_HOMEWORK_XP: HomeworkXpConfig = {
  easy: 2,
  medium: 2,
  hard: 3,
};

export interface HomeworkItem {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  dueDate: string; // REQUIRED YYYY-MM-DD (on or before)
  plannedWorkDate?: string | null;   // OPTIONAL YYYY-MM-DD
  plannedStartTime?: string | null;  // OPTIONAL HH:MM
  plannedEndTime?: string | null;    // OPTIONAL HH:MM
  difficulty: HomeworkDifficulty;
  xpReward: number; // configurable 2-3 XP default
  completed: boolean;
  completedAt: string | null;
  xpAwarded: boolean; // strict idempotency: never double-awarded
  createdAt: string;
  updatedAt: string;
}

export interface EducationProfile {
  isStudent: boolean;
  institutionName: string;
  courseDegree: string;
  department: string;
  academicYear: string;
  semester: string;
  collegeDays: number[]; // 0=Sun..6=Sat
  lectureStart: string;  // HH:MM
  lectureEnd: string;    // HH:MM
  lunchBreakTime: string; // HH:MM
  travelMinutesEachWay: number;
  examPreference: 'early_prep' | 'steady_review' | 'practice_focused';
  assignmentPreference: 'as_soon_as_assigned' | 'split_across_days' | 'close_to_deadline';
}

export interface LearningSkillConfig {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  objective: string;
  frequencyPerWeek: number; // 1-7
  preferredDays: number[];  // 0=Sun..6=Sat
  preferredTimeSlot: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  sessionMinutes: number;
}

export interface ComprehensiveSurvey {
  // 1. Personal Profile
  ageGroup?: string;
  occupation?: string;
  // 2. Daily Lifestyle
  lifestylePace: 'calm' | 'balanced' | 'busy';
  morningRoutinePreference: 'quick' | 'standard' | 'slow';
  screenTimeHabit: 'low' | 'moderate' | 'high';
  // 3. Sleep and Recovery
  wakeTime: string;
  sleepTime: string;
  typicalSleepHours: number;
  sleepQualityFeel: 'rested' | 'mixed' | 'tired';
  recoveryActivities: string[];
  // 4. Physical Activity and Fitness
  heightCm?: number | null;
  weightKg?: number | null;
  fitnessLevel: FitnessLevel;
  movementPreferences: string[];
  // 5. Food Preferences and Eating Habits
  dietPreference: 'balanced' | 'vegetarian' | 'vegan' | 'eggetarian' | 'high_protein' | 'other';
  mealRegularity: 'regular' | 'sometimes_skipped' | 'irregular';
  hydrationHabit: 'consistent' | 'needs_reminders' | 'low';
  // 6. General Health and Wellbeing (optional & private)
  healthConcerns: string[];
  medicalConditions: string;
  physicalLimitations: string;
  // 7. Stress, Focus and Productivity
  stressLevel: StressLevel;
  baselineEnergy: EnergyLevel;
  focusStyle: 'short_blocks' | 'standard_blocks' | 'deep_sessions';
  distractionTriggers: string[];
  // 8. Education and College
  education: EducationProfile;
  // 9. Learning and Skill Development
  learningSkills: LearningSkillConfig[];
  // 10. Personal Development and Hobbies
  hobbies: string[];
  includeDailyReflection: boolean;
  // 11. Goals and Future Aspirations
  personalGoals: string[];
  shortTermAspiration: string;
  longTermAspiration: string;
  // 12. Weekly Availability and Scheduling Preferences
  preferredFocusWindow: 'Morning' | 'Afternoon' | 'Evening' | 'Flexible';
  weekdaySchedules: WeekdaySchedule[];
  reminderPreference: 'off' | 'gentle' | 'active';
  // Metadata
  draftStep?: number;
  submitted: boolean;
  updatedAt: string;
}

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
  homeworkXpConfig?: HomeworkXpConfig;
  survey?: UserSurvey;
  comprehensiveSurvey?: ComprehensiveSurvey;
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
  subjects?: Subject[];
  timetableActivities?: TimetableActivity[];
  homework?: HomeworkItem[];
  reviews: DailyReview[];
  commandLogs: CommandLogItem[];
}
