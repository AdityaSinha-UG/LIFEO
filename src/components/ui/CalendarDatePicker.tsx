import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import {
  addDays,
  formatDisplayDate,
  formatMonthYear,
  getCalendarMonthGrid,
  parseLocalDate,
  toLocalDateString,
} from '../../lib/date';

/**
 * Interactive clickable calendar date picker for homework deadlines.
 * Supports Today, Tomorrow, navigating months, highlighting the selected date,
 * and confirming the chosen deadline. Never uses duration presets.
 */
export function CalendarDatePicker({
  value,
  onChange,
  label = 'Due Date (required)',
}: {
  value: string;
  onChange: (dateStr: string) => void;
  label?: string;
}) {
  const today = toLocalDateString();
  const tomorrow = addDays(today, 1);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(() => parseLocalDate(value || today));

  const cells = getCalendarMonthGrid(cursor.getFullYear(), cursor.getMonth());

  const pickDate = (dateStr: string) => {
    onChange(dateStr);
    setCursor(parseLocalDate(dateStr));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-slate-300">{label}</label>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => pickDate(today)}
            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
              value === today
                ? 'accent-soft'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => pickDate(tomorrow)}
            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
              value === tomorrow
                ? 'accent-soft'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            Tomorrow
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-[#0B0E12] px-3.5 py-2.5 text-left text-sm text-slate-100 transition hover:border-[var(--accent-border)]"
      >
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[var(--accent)]" />
          <span>{value ? formatDisplayDate(value) : 'Select due date...'}</span>
        </span>
        <span className="font-mono-num text-[11px] text-slate-400">{value || 'Pick'}</span>
      </button>

      {open && (
        <div className="rounded-2xl border border-white/12 bg-[#0E1218] p-3.5 shadow-xl">
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
              }
              className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-display text-xs font-semibold text-white">
              {formatMonthYear(cursor)}
            </span>
            <button
              type="button"
              onClick={() =>
                setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
              }
              className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium uppercase text-slate-500">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const selected = cell.dateStr === value;
              const isToday = cell.dateStr === today;
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => pickDate(cell.dateStr)}
                  className={`flex h-8 w-full items-center justify-center rounded-lg font-mono-num text-xs transition ${
                    selected
                      ? 'bg-[var(--accent)] font-bold text-[var(--accent-on)]'
                      : isToday
                      ? 'border border-[var(--accent-border)] text-[var(--accent)]'
                      : cell.inCurrentMonth
                      ? 'text-slate-200 hover:bg-white/[0.08]'
                      : 'text-slate-600 hover:bg-white/[0.03]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
            <span className="text-[11px] text-slate-400">
              Due on or before: <strong className="text-slate-200">{value}</strong>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="accent-btn inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[11px]"
            >
              <Check className="h-3 w-3" />
              Confirm Date
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
