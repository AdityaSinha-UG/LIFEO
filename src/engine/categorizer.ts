export type LifeOSCategory = 'DAILY QUESTS' | 'MAIN GOALS' | 'SIDE QUESTS';

export interface ClassificationResult {
  category: LifeOSCategory | null;
  confidence: 'high' | 'unclear';
  reason: string;
}

/**
 * Classifies an instruction or item into one of the three LIFEOS categories:
 * - DAILY QUESTS: daily tasks, recurring routines, everyday habits
 * - MAIN GOALS: major long-term objectives, important ambitions, large learning/project goals
 * - SIDE QUESTS: smaller supporting goals, short-term objectives, optional activities
 *
 * Returns `confidence: 'unclear'` when the instruction is too ambiguous to guess safely.
 */
export function classifyLifeOSItem(
  text: string,
  hint?: 'task' | 'routine' | 'habit' | 'main' | 'side'
): ClassificationResult {
  if (hint === 'task' || hint === 'routine' || hint === 'habit') {
    return {
      category: 'DAILY QUESTS',
      confidence: 'high',
      reason: `Mapped ${hint} to Daily Quests.`,
    };
  }
  if (hint === 'main') {
    return {
      category: 'MAIN GOALS',
      confidence: 'high',
      reason: 'Explicitly marked as a Main Goal.',
    };
  }
  if (hint === 'side') {
    return {
      category: 'SIDE QUESTS',
      confidence: 'high',
      reason: 'Explicitly marked as a Side Quest.',
    };
  }

  const s = text.toLowerCase().trim();
  if (!s) {
    return { category: null, confidence: 'unclear', reason: 'Empty description.' };
  }

  // Explicit category phrasing
  if (/\b(main goal|main quest|major goal|long-?term|master|clear jlpt|degree|career transition)\b/.test(s)) {
    return {
      category: 'MAIN GOALS',
      confidence: 'high',
      reason: 'Detected major long-term objective.',
    };
  }
  if (/\b(side quest|side goal|supporting goal|short-?term|optional|bonus|polish|portfolio|github|internship|apply|resume)\b/.test(s)) {
    return {
      category: 'SIDE QUESTS',
      confidence: 'high',
      reason: 'Detected smaller supporting or short-term objective.',
    };
  }
  if (/\b(every day|daily|routine|habit|today|tomorrow|tonight|morning|evening|hydration|water|walk|stretch|reminder|task)\b/.test(s)) {
    return {
      category: 'DAILY QUESTS',
      confidence: 'high',
      reason: 'Detected daily task, routine, or everyday habit.',
    };
  }

  // Large learning/project ambitions
  if (/\b(jlpt|dsa|data structures|algorithms|build (?:a |an )?(?:app|project|platform|system)|learn japanese)\b/.test(s)) {
    return {
      category: 'MAIN GOALS',
      confidence: 'high',
      reason: 'Detected large learning or project ambition.',
    };
  }

  // If ambiguous, explicitly avoid guessing
  return {
    category: null,
    confidence: 'unclear',
    reason: 'Ambiguous scope — clarification required.',
  };
}
