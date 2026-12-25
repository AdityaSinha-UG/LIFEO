import {
  CommandParseResult,
  Habit,
  PlayerProfile,
  ProposedAction,
  Quest,
  Routine,
  Task,
  TaskCategory,
  TaskPriority,
} from '../types';
import { breakdownLocalGoal, inferCategory } from './localPlanner';
import { classifyLifeOSItem } from './categorizer';
import { generateId } from '../lib/validation';
import { toLocalDateString } from '../lib/date';

export interface CommandContext {
  profile: PlayerProfile;
  quests: Quest[];
  routines: Routine[];
  habits?: Habit[];
  tasks: Task[];
  selectedDate: string;
}

/**
 * Pluggable interface so a future AI provider can be dropped in
 * without rewriting any UI or state logic.
 */
export interface CommandProvider {
  id: string;
  label: string;
  isLocal: boolean;
  parse(input: string, ctx: CommandContext, mode: 'onboarding' | 'edit_life' | 'command'): Promise<CommandParseResult>;
}

function extractTimeHint(text: string): string | null {
  const s = text.toLowerCase();
  const hhmm = text.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i);
  if (hhmm) return hhmm[1].toUpperCase();
  if (/\bmorning\b/.test(s)) return 'Morning';
  if (/\bafternoon\b/.test(s)) return 'Afternoon';
  if (/\bevening\b/.test(s)) return 'Evening';
  if (/\bnight\b/.test(s)) return 'Night';
  return null;
}

function extractMinutes(text: string, fallback = 30): number {
  const m = text.match(/(\d{1,3})\s*(?:min|mins|minute|minutes)\b/i);
  if (m) return Math.max(5, Math.min(240, Number(m[1])));
  const h = text.match(/(\d(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)\b/i);
  if (h) return Math.max(15, Math.min(240, Math.round(Number(h[1]) * 60)));
  return fallback;
}

function findMatchingRoutine(text: string, routines: Routine[]): Routine | undefined {
  const lower = text.toLowerCase();
  return routines.find((r) => {
    const words = r.title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    return words.some((w) => lower.includes(w));
  });
}

function findMatchingQuest(text: string, quests: Quest[]): Quest | undefined {
  const lower = text.toLowerCase();
  return quests.find((q) => {
    const words = q.title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    return words.some((w) => lower.includes(w));
  });
}

function cleanClause(raw: string): string {
  return raw
    .replace(/^(i want to|i need to|my goal is to|add|create|schedule|move|shift|change|practice|study|learn|start|do)\s+/i, '')
    .replace(/\.$/, '')
    .trim();
}

function extractScheduleRange(text: string): { start: string; end: string } | null {
  const m = text.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:to|-|–)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i);
  if (!m) return null;
  return { start: m[1].trim(), end: m[2].trim() };
}

export function parseLocalCommand(
  rawInput: string,
  ctx: CommandContext,
  mode: 'onboarding' | 'edit_life' | 'command' = 'command'
): CommandParseResult {
  const input = rawInput.trim();
  if (!input) {
    return {
      intent: 'clarification',
      conciseResponse: 'I need clarification.',
      actions: [],
      clarifyingQuestions: ['Describe a task, routine, quest, or schedule change.'],
    };
  }

  const lower = input.toLowerCase();
  const actions: ProposedAction[] = [];
  const clarifyingQuestions: string[] = [];
  const today = ctx.selectedDate || toLocalDateString();

  // Check for unsupported meta-requests (honest transparency)
  if (/(email|calendar sync|google calendar|whatsapp|slack|weather|stock|crypto|delete everything|hack|medical diagnosis|hormone)/.test(lower)) {
    return {
      intent: 'unsupported',
      conciseResponse: 'Unable to complete this change.',
      actions: [],
      clarifyingQuestions: [],
      limitationsNote:
        'The local offline parser only modifies LIFEO tasks, routines, quests, habits, and schedule preferences. External integrations and medical inferences are not supported.',
    };
  }

  // Detect explicit schedule / availability updates
  const scheduleRange = extractScheduleRange(input);
  if (
    /(college|work|class|schedule)\b/.test(lower) &&
    (scheduleRange || /(more free time|free in the evening|changed|updated|busy)/.test(lower))
  ) {
    const timeHint = extractTimeHint(input);
    actions.push({
      id: generateId('act'),
      type: 'update_profile',
      label: 'Update schedule availability',
      detail: scheduleRange
        ? `Set usual schedule window to ${scheduleRange.start} – ${scheduleRange.end}`
        : timeHint
        ? `Set preferred focus window to ${timeHint}`
        : 'Update schedule notes in your profile',
      payload: {
        scheduleSummary: input.slice(0, 220),
        ...(scheduleRange ? { usualScheduleStart: scheduleRange.start, usualScheduleEnd: scheduleRange.end } : {}),
        ...(timeHint && ['Morning', 'Afternoon', 'Evening'].includes(timeHint)
          ? { preferredFocusWindow: timeHint }
          : {}),
      },
      selected: true,
    });
  }

  // Split into clauses for multi-instruction parsing ("Move Japanese to evening and add DSA")
  const clauses = input
    .split(/(?:\.|;|\n|\band then\b|\band also\b|\band\b(?=\s+(?:add|move|shift|create|start|pause|archive|practice|study|learn|update|keep|build|apply|sleep|walk|hydrat)))/i)
    .map((c) => c.trim())
    .filter((c) => c.length >= 3);

  const timeFallback = extractTimeHint(input);

  for (const clause of clauses) {
    const cLower = clause.toLowerCase();
    const cTime = extractTimeHint(clause) || timeFallback;
    const cMins = extractMinutes(clause, 30);

    // 1. Move / shift / update existing routine or task
    if (/(move|shift|reschedule|change|push|update)\b/.test(cLower)) {
      const existingRoutine = findMatchingRoutine(clause, ctx.routines);
      if (existingRoutine) {
        const nextTime = extractTimeHint(clause) || (/(evening)/.test(lower) ? 'Evening' : existingRoutine.preferredTime);
        if (!nextTime) {
          clarifyingQuestions.push(`What time window should "${existingRoutine.title}" move to?`);
        } else {
          actions.push({
            id: generateId('act'),
            type: 'update_routine',
            label: `Update routine: ${existingRoutine.title}`,
            detail: `Move preferred time to ${nextTime} (replaces existing record, no duplicate)`,
            targetId: existingRoutine.id,
            payload: { preferredTime: nextTime },
            selected: true,
          });
        }
        continue;
      }

      const existingQuest = findMatchingQuest(clause, ctx.quests);
      if (existingQuest) {
        const nextStatus = /(pause)/.test(cLower)
          ? 'paused'
          : /(archive|stop|drop)/.test(cLower)
          ? 'archived'
          : /(complete|finish)/.test(cLower)
          ? 'completed'
          : 'active';
        actions.push({
          id: generateId('act'),
          type: 'update_quest',
          label: `Update quest: ${existingQuest.title}`,
          detail: `Set status to ${nextStatus}`,
          targetId: existingQuest.id,
          payload: { status: nextStatus },
          selected: true,
        });
        continue;
      }

      if (cLower.includes('schedule') || cLower.includes('college') || cLower.includes('work')) {
        continue;
      }
    }

    // 2. Onboarding: recognize known goal/routine keywords without inventing unstated schedules
    if (mode === 'onboarding') {
      const recognizedPatterns: Array<{
        regex: RegExp;
        title: string;
        category: TaskCategory;
        kind: 'main_quest' | 'side_quest' | 'routine' | 'habit';
        desc: string;
      }> = [
        {
          regex: /\b(jlpt|japanese|kanji|nihongo)\b/i,
          title: 'Clear JLPT N5',
          category: 'Learning',
          kind: 'main_quest',
          desc: 'Structured Japanese vocabulary, grammar, and listening practice.',
        },
        {
          regex: /\b(dsa|leetcode|data structures|algorithms|programming)\b/i,
          title: 'Improve Programming & DSA',
          category: 'Learning',
          kind: 'main_quest',
          desc: 'Consistent problem-solving and core algorithm mastery.',
        },
        {
          regex: /\b(project|portfolio|app|github|web dev|software)\b/i,
          title: 'Build Development Projects',
          category: 'Projects',
          kind: 'main_quest',
          desc: 'Ship practical portfolio projects with clean architecture.',
        },
        {
          regex: /\b(internship|job search|resume|apply|career)\b/i,
          title: 'Internship & Job Search',
          category: 'Career',
          kind: 'side_quest',
          desc: 'Shortlist roles, polish resume, and submit steady applications.',
        },
        {
          regex: /\b(hydrate|water|hydration)\b/i,
          title: 'Daily Hydration',
          category: 'Nutrition',
          kind: 'habit',
          desc: 'Track consistent water intake daily.',
        },
        {
          regex: /\b(walk|gym|workout|exercise|running|movement|stretch|mobility|recovery)\b/i,
          title: 'Movement & Recovery Routine',
          category: 'Recovery',
          kind: 'habit',
          desc: 'Low-friction daily movement and recovery habit.',
        },
        {
          regex: /\b(sleep|bedtime|rest)\b/i,
          title: 'Consistent Sleep Routine',
          category: 'Recovery',
          kind: 'habit',
          desc: 'Protect daily sleep window.',
        },
      ];

      let matched = false;
      for (const pat of recognizedPatterns) {
        if (pat.regex.test(clause)) {
          matched = true;
          if (pat.kind === 'main_quest' || pat.kind === 'side_quest') {
            const exists = ctx.quests.some(
              (q) => q.title.toLowerCase() === pat.title.toLowerCase()
            );
            if (!exists && !actions.some((a) => a.label.includes(pat.title))) {
              actions.push({
                id: generateId('act'),
                type: 'create_quest',
                label: `Create ${pat.kind === 'main_quest' ? 'Main Quest' : 'Side Quest'}: ${pat.title}`,
                detail: pat.desc,
                payload: {
                  questType: pat.kind === 'main_quest' ? 'main' : 'side',
                  title: pat.title,
                  description: pat.desc,
                  category: pat.category,
                  priority: pat.kind === 'main_quest' ? 'Must do' : 'Should do',
                  milestones: breakdownLocalGoal({
                    name: pat.title,
                    description: pat.desc,
                    category: pat.category,
                  }),
                },
                selected: true,
              });
            }
          } else if (pat.kind === 'habit') {
            const exists = (ctx.habits ?? []).some(
              (h) => h.title.toLowerCase() === pat.title.toLowerCase()
            );
            if (!exists && !actions.some((a) => a.label.includes(pat.title))) {
              actions.push({
                id: generateId('act'),
                type: 'create_habit',
                label: `Create habit: ${pat.title}`,
                detail: pat.desc,
                payload: {
                  title: pat.title,
                  category: pat.category,
                  frequency: 'daily',
                  notes: pat.desc,
                },
                selected: true,
              });
            }
          }
        }
      }
      if (matched) continue;
    }

    // 3. Explicit Quest / Goal creation with automatic categorisation
    if (/(main quest|side quest|main goal|side goal|quest|long-?term goal|goal)\b/.test(cLower)) {
      const explicitHint = /side/.test(cLower)
        ? 'side'
        : /main|long-?term/.test(cLower)
        ? 'main'
        : undefined;
      const title = cleanClause(
        clause.replace(/(new|create|add|start)?\s*(main|side)?\s*(quest|long-?term goal|goal)[:\s-]*/i, '')
      );
      if (title.length >= 3) {
        const cls = classifyLifeOSItem(clause, explicitHint);
        if (cls.confidence === 'unclear') {
          clarifyingQuestions.push(
            `Should "${title}" be added under DAILY QUESTS, MAIN GOALS, or SIDE QUESTS?`
          );
          continue;
        }
        const questType = cls.category === 'SIDE QUESTS' ? 'side' : 'main';
        const category = inferCategory(title);
        actions.push({
          id: generateId('act'),
          type: 'create_quest',
          label: `Create ${cls.category === 'MAIN GOALS' ? 'Main Goal' : 'Side Quest'}: ${title}`,
          detail: `${cls.category} • ${category} • Includes suggested milestones`,
          payload: {
            questType,
            title,
            description: `Created via command interface.`,
            category,
            priority: questType === 'main' ? 'Must do' : 'Should do',
            milestones: breakdownLocalGoal({ name: title, description: '', category }),
          },
          selected: true,
        });
        continue;
      }
    }

    // 4. Explicit Routine creation
    if (/(routine|every day|daily|recurring|session|add time for)\b/.test(cLower)) {
      const cleaned = cleanClause(
        clause.replace(/^(add time for|add a|create a|make a|add|create)\s+/i, '')
          .replace(/\b(routine|every day|daily|recurring)\b/gi, '')
      );
      if (cleaned.length >= 3) {
        const existing = findMatchingRoutine(cleaned, ctx.routines);
        if (existing) {
          actions.push({
            id: generateId('act'),
            type: 'update_routine',
            label: `Update routine: ${existing.title}`,
            detail: `Adjust to ${cTime ?? existing.preferredTime ?? 'Flexible'} (${cMins} min)`,
            targetId: existing.id,
            payload: {
              preferredTime: cTime ?? existing.preferredTime,
              estimatedMinutes: cMins,
            },
            selected: true,
          });
        } else {
          const category = inferCategory(cleaned);
          actions.push({
            id: generateId('act'),
            type: 'create_routine',
            label: `Create routine: ${cleaned}`,
            detail: `DAILY QUESTS • ${category} • ${cMins} min • ${cTime ?? 'Flexible'}`,
            payload: {
              title: cleaned,
              category,
              preferredTime: cTime,
              estimatedMinutes: cMins,
              daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
              notes: 'Added via command interface.',
            },
            selected: true,
          });
        }
        continue;
      }
    }

    // 5. Explicit Habit creation
    if (/\bhabit\b/.test(cLower)) {
      const title = cleanClause(clause.replace(/\b(habit|daily|add|create|track)\b/gi, ''));
      if (title.length >= 3) {
        actions.push({
          id: generateId('act'),
          type: 'create_habit',
          label: `Create habit: ${title}`,
          detail: `DAILY QUESTS • ${inferCategory(title)} • Daily`,
          payload: {
            title,
            category: inferCategory(title),
            frequency: 'daily',
            notes: 'Created via command interface.',
          },
          selected: true,
        });
        continue;
      }
    }

    // 6. Explicit Task creation (fallback for actionable clauses in command/edit mode)
    if (mode !== 'onboarding' && /(add|task|todo|remind|study|practice|build|apply|finish|write|solve|read)\b/.test(cLower)) {
      const title = cleanClause(clause.replace(/^(add task|add a task|task|todo)[:\s-]*/i, ''));
      if (title.length >= 3) {
        const category = inferCategory(title);
        const priority: TaskPriority = /(urgent|must|important|deadline|exam)/.test(cLower)
          ? 'Must do'
          : 'Should do';
        actions.push({
          id: generateId('act'),
          type: 'create_task',
          label: `Add task: ${title}`,
          detail: `DAILY QUESTS • ${today} • ${category} • ${cMins} min${cTime ? ` • ${cTime}` : ''}`,
          payload: {
            taskDate: today,
            title,
            category,
            priority,
            estimatedMinutes: cMins,
            preferredTime: cTime,
            notes: 'Added via command interface.',
          },
          selected: true,
        });
      }
    }
  }

  // Deduplicate actions by label
  const uniqueActions: ProposedAction[] = [];
  const seenLabels = new Set<string>();
  for (const a of actions) {
    const key = a.label.toLowerCase();
    if (!seenLabels.has(key)) {
      seenLabels.add(key);
      uniqueActions.push(a);
    }
  }

  if (mode === 'onboarding' && uniqueActions.length > 0 && !scheduleRange && !timeFallback) {
    clarifyingQuestions.push('What are your usual busy hours (e.g., college/work 9:00 AM - 5:00 PM) and preferred focus window (morning/evening)?');
  }

  if (uniqueActions.length === 0) {
    return {
      intent: 'clarification',
      conciseResponse: 'I need clarification.',
      actions: [],
      clarifyingQuestions:
        clarifyingQuestions.length > 0
          ? clarifyingQuestions
          : [
              mode === 'onboarding'
                ? 'Try mentioning your schedule window (e.g., "college 9am-5pm"), main goals (e.g., "JLPT N5, DSA, projects"), and daily habits.'
                : 'Try phrasing clearly, e.g. "Add task: Solve 2 DSA problems 40 min", "Move Japanese to evening", or "Create side quest: Apply for internships".',
            ],
      limitationsNote:
        'Using local deterministic parser (no cloud AI API). Only recognized structured commands are proposed.',
    };
  }

  const intent =
    mode === 'onboarding'
      ? 'onboarding'
      : mode === 'edit_life'
      ? 'edit_life'
      : uniqueActions.every((a) => a.type === 'create_task')
      ? 'add_task'
      : 'edit_life';

  const summaryResponse =
    uniqueActions.length === 1
      ? uniqueActions[0].type === 'create_routine'
        ? 'Review proposed routine.'
        : uniqueActions[0].type === 'update_routine'
        ? 'Review routine update.'
        : uniqueActions[0].type === 'create_quest'
        ? 'Review proposed quest.'
        : uniqueActions[0].type === 'create_task'
        ? 'Review proposed task.'
        : 'Review proposed change.'
      : `Review ${uniqueActions.length} proposed changes.`;

  return {
    intent,
    conciseResponse: clarifyingQuestions.length > 0 ? 'I need clarification.' : summaryResponse,
    actions: uniqueActions,
    clarifyingQuestions,
    limitationsNote:
      'Local parser mode — review all proposed changes before applying. Future cloud AI providers can plug into CommandProvider.',
  };
}

export const localCommandProvider: CommandProvider = {
  id: 'local-deterministic',
  label: 'Local Offline Parser',
  isLocal: true,
  async parse(input, ctx, mode) {
    return parseLocalCommand(input, ctx, mode);
  },
};
