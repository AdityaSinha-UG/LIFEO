export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + offset);
  return toLocalDateString(d);
}

export function getYesterdayDateString(base: Date = new Date()): string {
  return addDays(toLocalDateString(base), -1);
}

export function getTomorrowDateString(base: Date = new Date()): string {
  return addDays(toLocalDateString(base), 1);
}

export function getPastDateString(daysAgo: number, base: Date = new Date()): string {
  return addDays(toLocalDateString(base), -daysAgo);
}

export function formatDisplayDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortWeekday(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatRelativeDayLabel(dateStr: string): string {
  const today = toLocalDateString();
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  return formatDisplayDate(dateStr);
}

export function getDateRangeList(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 400) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function getCalendarMonthGrid(year: number, monthIndex: number): Array<{
  dateStr: string;
  day: number;
  inCurrentMonth: boolean;
}> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const startDate = new Date(year, monthIndex, 1 - startWeekday);
  const cells: Array<{ dateStr: string; day: number; inCurrentMonth: boolean }> = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    cells.push({
      dateStr: toLocalDateString(d),
      day: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function getGreeting(name?: string, now: Date = new Date()): string {
  const hour = now.getHours();
  let prefix = 'Good evening';
  if (hour < 12) prefix = 'Good morning';
  else if (hour < 17) prefix = 'Good afternoon';

  const first = name?.trim().split(/\s+/)[0];
  return first ? `${prefix}, ${first}` : prefix;
}
