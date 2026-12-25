import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TaskCategory,
  TaskPriority,
} from '../types';

export function isValidTimeHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim());
}

export function sanitizeText(input: string, maxLength = 1000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function validateCategory(value: unknown): TaskCategory {
  if (typeof value === 'string' && (TASK_CATEGORIES as string[]).includes(value)) {
    return value as TaskCategory;
  }
  return 'Personal';
}

export function validatePriority(value: unknown): TaskPriority {
  if (typeof value === 'string' && (TASK_PRIORITIES as string[]).includes(value)) {
    return value as TaskPriority;
  }
  return 'Should do';
}

export function clampMinutes(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 30;
  return Math.max(5, Math.min(240, Math.round(n)));
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
