import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { addDays, formatShortDate, getDateRangeList, toLocalDateString } from '../lib/date';
import { calculateLevelProgress } from '../engine/xpEngine';
import { EmptyState } from '../components/ui/Primitives';

type MetricKey =
  | 'tasks_completed'
  | 'xp_earned'
  | 'level_progression'
  | 'main_quests'
  | 'side_quests'
  | 'habit_consistency'
  | 'learning_minutes'
  | 'fitness_activity'
  | 'wellbeing_sleep';

type RangeKey = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

const METRICS: Array<{ key: MetricKey; label: string; unit: string; chart: 'bar' | 'area' | 'line'; color: string }> = [
  { key: 'tasks_completed', label: 'Tasks Completed', unit: 'tasks', chart: 'bar', color: '#B5FF79' },
  { key: 'xp_earned', label: 'XP Earned', unit: 'XP', chart: 'bar', color: '#22D3EE' },
  { key: 'level_progression', label: 'Level Progression', unit: 'LVL', chart: 'area', color: '#A78BFA' },
  { key: 'main_quests', label: 'Main Quest Progress', unit: '%', chart: 'bar', color: '#B5FF79' },
  { key: 'side_quests', label: 'Side Quest Progress', unit: '%', chart: 'bar', color: '#38BDF8' },
  { key: 'habit_consistency', label: 'Habit Consistency', unit: 'check-ins', chart: 'bar', color: '#34D399' },
  { key: 'learning_minutes', label: 'Study & Learning Activity', unit: 'min', chart: 'area', color: '#FBBF24' },
  { key: 'fitness_activity', label: 'Fitness & Recovery Sessions', unit: 'sessions', chart: 'bar', color: '#4ADE80' },
  { key: 'wellbeing_sleep', label: 'Sleep Tracking (hrs)', unit: 'hrs', chart: 'line', color: '#FB7185' },
];

export function ProgressView() {
  const { tasks, xpEvents, quests, habits, wellbeingEntries, profile } = useLifeOS();

  const today = toLocalDateString();
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('tasks_completed');
  const [compareMetric, setCompareMetric] = useState<MetricKey | 'none'>('none');
  const [range, setRange] = useState<RangeKey>('weekly');
  const [customStart, setCustomStart] = useState(addDays(today, -13));
  const [customEnd, setCustomEnd] = useState(today);

  const dateList = useMemo(() => {
    if (range === 'daily') return [today];
    if (range === 'weekly') return getDateRangeList(addDays(today, -6), today);
    if (range === 'monthly') return getDateRangeList(addDays(today, -29), today);
    if (range === 'yearly') {
      // Sample weekly buckets over the last 365 days
      const pts: string[] = [];
      for (let i = 364; i >= 0; i -= 14) pts.push(addDays(today, -i));
      if (pts[pts.length - 1] !== today) pts.push(today);
      return pts;
    }
    return getDateRangeList(customStart <= customEnd ? customStart : customEnd, customEnd >= customStart ? customEnd : customStart);
  }, [range, today, customStart, customEnd]);

  const activeMeta = METRICS.find((m) => m.key === selectedMetric)!;
  const compareMeta = compareMetric !== 'none' ? METRICS.find((m) => m.key === compareMetric) : null;

  const isQuestMetric = selectedMetric === 'main_quests' || selectedMetric === 'side_quests';

  const chartData = useMemo(() => {
    if (isQuestMetric) {
      const targetType = selectedMetric === 'main_quests' ? 'main' : 'side';
      return quests
        .filter((q) => q.questType === targetType && q.status !== 'archived')
        .map((q) => {
          const total = q.milestones.length;
          const done = q.milestones.filter((m) => m.completed).length;
          const pct = total > 0 ? Math.round((done / total) * 100) : q.status === 'completed' ? 100 : 0;
          return {
            label: q.title.length > 20 ? q.title.slice(0, 20) + '…' : q.title,
            fullLabel: q.title,
            primary: pct,
            compare: 0,
          };
        });
    }

    const getValForDate = (key: MetricKey, d: string): number => {
      if (key === 'tasks_completed') {
        return tasks.filter((t) => t.taskDate === d && t.completed).length;
      }
      if (key === 'xp_earned') {
        return xpEvents.filter((e) => e.taskDate === d).reduce((s, e) => s + e.amount, 0);
      }
      if (key === 'level_progression') {
        const cumXp = xpEvents
          .filter((e) => e.taskDate <= d)
          .reduce((s, e) => s + e.amount, 0);
        return calculateLevelProgress(cumXp, profile.xpConfig).level;
      }
      if (key === 'habit_consistency') {
        return habits.filter((h) => h.completedDates.includes(d)).length;
      }
      if (key === 'learning_minutes') {
        return tasks
          .filter(
            (t) =>
              t.taskDate === d &&
              t.completed &&
              (t.category === 'Learning' || t.category === 'Projects' || t.category === 'College')
          )
          .reduce((s, t) => s + t.estimatedMinutes, 0);
      }
      if (key === 'fitness_activity') {
        const taskCount = tasks.filter(
          (t) =>
            t.taskDate === d &&
            t.completed &&
            (t.category === 'Health' || t.category === 'Recovery')
        ).length;
        const wbMove = wellbeingEntries.some(
          (w) => w.date === d && w.entrySource === 'self_reported' && (w.movementDone || w.recoveryRoutineDone)
        )
          ? 1
          : 0;
        return taskCount + wbMove;
      }
      if (key === 'wellbeing_sleep') {
        const e = wellbeingEntries.find((w) => w.date === d && w.entrySource === 'self_reported');
        return e?.sleepHours ?? 0;
      }
      return 0;
    };

    return dateList.map((d) => ({
      label: formatShortDate(d),
      fullLabel: d,
      primary: getValForDate(selectedMetric, d),
      compare: compareMeta ? getValForDate(compareMeta.key, d) : 0,
    }));
  }, [
    isQuestMetric,
    selectedMetric,
    compareMeta,
    dateList,
    tasks,
    xpEvents,
    quests,
    habits,
    wellbeingEntries,
    profile.xpConfig,
  ]);

  const hasAnyNonZero = chartData.some((d) => d.primary > 0 || d.compare > 0);
  const summaryTotal = chartData.reduce((s, d) => s + d.primary, 0);
  const summaryAvg =
    chartData.length > 0 ? Math.round((summaryTotal / chartData.length) * 10) / 10 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
          Unified Progress Centre
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Select any metric below to inspect your real stored records. No fabricated historical data.
        </p>
      </div>

      {/* Controls Card */}
      <div className="surface-card space-y-4 rounded-2xl p-4 md:p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Primary Metric
            </label>
            <select
              value={selectedMetric}
              onChange={(e) => setSelectedMetric(e.target.value as MetricKey)}
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
            >
              {METRICS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {!isQuestMetric && (
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Compare Against (optional)
              </label>
              <select
                value={compareMetric}
                onChange={(e) => setCompareMetric(e.target.value as MetricKey | 'none')}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="none">None</option>
                {METRICS.filter(
                  (m) =>
                    m.key !== selectedMetric &&
                    m.key !== 'main_quests' &&
                    m.key !== 'side_quests'
                ).map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isQuestMetric && (
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Time Range
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as RangeKey[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium capitalize transition ${
                      range === r
                        ? 'accent-soft'
                        : 'border-white/10 bg-[#0B0E12] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {range === 'custom' && !isQuestMetric && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.06] pt-3">
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Start
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              End
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
          </div>
        )}
      </div>

      {/* Stat Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Selected</div>
          <div className="mt-1 font-display text-base font-bold text-white">{activeMeta.label}</div>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            {isQuestMetric || selectedMetric === 'level_progression' ? 'Peak' : 'Total in Range'}
          </div>
          <div className="mt-1 font-mono-num text-xl font-bold text-[var(--accent)]">
            {isQuestMetric || selectedMetric === 'level_progression'
              ? Math.max(0, ...chartData.map((d) => d.primary))
              : summaryTotal}{' '}
            <span className="text-xs font-normal text-slate-400">{activeMeta.unit}</span>
          </div>
        </div>
        <div className="surface-card col-span-2 rounded-2xl p-4 sm:col-span-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Average</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-white">
            {summaryAvg}{' '}
            <span className="text-xs font-normal text-slate-400">{activeMeta.unit}</span>
          </div>
        </div>
      </div>

      {/* Unified Chart Canvas */}
      {chartData.length === 0 || !hasAnyNonZero ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No recorded data for this selection yet"
          description="Complete tasks, update quest milestones, or log wellbeing entries to populate this chart with real data."
        />
      ) : (
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">
              {activeMeta.label}
              {compareMeta ? ` vs ${compareMeta.label}` : ''}
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: activeMeta.color }}
                />
                {activeMeta.label}
              </span>
              {compareMeta && (
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: compareMeta.color }}
                  />
                  {compareMeta.label}
                </span>
              )}
            </div>
          </div>

          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {activeMeta.chart === 'bar' && !compareMeta ? (
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12161C',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
                  />
                  <Bar dataKey="primary" name={activeMeta.label} fill={activeMeta.color} radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : activeMeta.chart === 'area' && !compareMeta ? (
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12161C',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
                  />
                  <Area
                    type="monotone"
                    dataKey="primary"
                    name={activeMeta.label}
                    stroke={activeMeta.color}
                    fill={activeMeta.color}
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              ) : (
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12161C',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ''}
                  />
                  <Line
                    type="monotone"
                    dataKey="primary"
                    name={activeMeta.label}
                    stroke={activeMeta.color}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  {compareMeta && (
                    <Line
                      type="monotone"
                      dataKey="compare"
                      name={compareMeta.label}
                      stroke={compareMeta.color}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={{ r: 3 }}
                    />
                  )}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
