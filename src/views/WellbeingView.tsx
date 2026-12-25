import React, { useState } from 'react';
import { HeartPulse, ShieldCheck, FileText, Trash2, Plus } from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { toLocalDateString } from '../lib/date';
import { WellbeingEntry } from '../types';
import { EmptyState } from '../components/ui/Primitives';

const MOODS: Array<{ key: NonNullable<WellbeingEntry['mood']>; label: string }> = [
  { key: 'great', label: 'Great' },
  { key: 'good', label: 'Good' },
  { key: 'okay', label: 'Okay' },
  { key: 'low', label: 'Low' },
  { key: 'stressed', label: 'Stressed' },
];

export function WellbeingView() {
  const { wellbeingEntries, saveWellbeingEntry, deleteWellbeingEntry } = useLifeOS();
  const [tab, setTab] = useState<'self_reported' | 'verified_medical'>('self_reported');

  const [date, setDate] = useState(toLocalDateString());
  const [sleepHours, setSleepHours] = useState('7.5');
  const [sleepQuality, setSleepQuality] = useState<number>(4);
  const [energyLevel, setEnergyLevel] = useState<number>(3);
  const [mood, setMood] = useState<NonNullable<WellbeingEntry['mood']>>('good');
  const [recoveryRoutineDone, setRecoveryRoutineDone] = useState(false);
  const [movementDone, setMovementDone] = useState(false);
  const [movementNotes, setMovementNotes] = useState('');
  const [hydrationLiters, setHydrationLiters] = useState('');
  const [notes, setNotes] = useState('');

  // Verified medical record form
  const [medicalProvider, setMedicalProvider] = useState('');
  const [medicalMetricLabel, setMedicalMetricLabel] = useState('');
  const [medicalMetricValue, setMedicalMetricValue] = useState('');
  const [medicalMetricUnit, setMedicalMetricUnit] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');

  const handleSaveSelfReport = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveWellbeingEntry({
      date,
      entrySource: 'self_reported',
      sleepHours: sleepHours ? Number(sleepHours) : null,
      sleepQuality,
      energyLevel,
      mood,
      recoveryRoutineDone,
      movementDone,
      movementNotes: movementNotes.trim(),
      hydrationLiters: hydrationLiters ? Number(hydrationLiters) : null,
      notes: notes.trim(),
    });
    setMovementNotes('');
    setNotes('');
  };

  const handleSaveMedical = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicalMetricLabel.trim() || !medicalMetricValue.trim()) return;
    await saveWellbeingEntry({
      date,
      entrySource: 'verified_medical',
      sleepHours: null,
      sleepQuality: null,
      energyLevel: null,
      mood: null,
      recoveryRoutineDone: false,
      movementDone: false,
      movementNotes: '',
      hydrationLiters: null,
      notes: medicalNotes.trim(),
      medicalProvider: medicalProvider.trim() || undefined,
      medicalRecordDate: date,
      medicalMetricLabel: medicalMetricLabel.trim(),
      medicalMetricValue: medicalMetricValue.trim(),
      medicalMetricUnit: medicalMetricUnit.trim() || undefined,
    });
    setMedicalMetricLabel('');
    setMedicalMetricValue('');
    setMedicalMetricUnit('');
    setMedicalNotes('');
  };

  const visibleEntries = wellbeingEntries
    .filter((e) => e.entrySource === tab)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
          Wellbeing Journal
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Private, optional check-ins stored solely on this device.
        </p>
      </div>

      {/* Health Safety Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-teal-500/25 bg-teal-500/8 px-4 py-3 text-xs text-teal-100/90">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
        <p>
          <strong>Health Safety &amp; Privacy:</strong> Self-reported lifestyle check-ins and
          verified medical records are stored separately. LIFEO never estimates hormone levels,
          medical conditions, diagnoses, or internal body changes from lifestyle entries.
        </p>
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('self_reported')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition ${
            tab === 'self_reported'
              ? 'accent-soft'
              : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-100'
          }`}
        >
          <HeartPulse className="h-3.5 w-3.5" />
          Self-Reported Check-In
        </button>
        <button
          type="button"
          onClick={() => setTab('verified_medical')}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition ${
            tab === 'verified_medical'
              ? 'accent-soft'
              : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-100'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Verified Medical Records
        </button>
      </div>

      {/* Entry Form */}
      {tab === 'self_reported' ? (
        <form onSubmit={handleSaveSelfReport} className="surface-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-white">
              Log Optional Check-In
            </h2>
            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
              Self-Reported
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Sleep Duration (hrs)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">Hydration (liters, optional)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={hydrationLiters}
                onChange={(e) => setHydrationLiters(e.target.value)}
                placeholder="e.g., 2.0"
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">
                Perceived Sleep Quality ({sleepQuality}/5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={sleepQuality}
                onChange={(e) => setSleepQuality(Number(e.target.value))}
                className="w-full accent-[#A3E635]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">
                Energy Level ({energyLevel}/5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-[#A3E635]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-400">General Mood</label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value as NonNullable<WellbeingEntry['mood']>)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              >
                {MOODS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={recoveryRoutineDone}
                onChange={(e) => setRecoveryRoutineDone(e.target.checked)}
                className="h-4 w-4 accent-[#A3E635]"
              />
              Recovery routine completed
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={movementDone}
                onChange={(e) => setMovementDone(e.target.checked)}
                className="h-4 w-4 accent-[#A3E635]"
              />
              Movement / walk completed
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={movementNotes}
              onChange={(e) => setMovementNotes(e.target.value)}
              placeholder="Movement notes (optional)"
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Private reflection notes (optional)"
              className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Check-In
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSaveMedical} className="surface-card space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-white">
              Add Verified Medical Measurement
            </h2>
            <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-teal-300">
              Verified Medical Record
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Record exact measurements copied from a clinician or lab report. Never estimated by LIFEO.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3 py-2 text-sm text-slate-100"
            />
            <input
              type="text"
              value={medicalProvider}
              onChange={(e) => setMedicalProvider(e.target.value)}
              placeholder="Clinic / Lab / Provider (optional)"
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={medicalMetricLabel}
              onChange={(e) => setMedicalMetricLabel(e.target.value)}
              placeholder="Measurement name (e.g., Vitamin D)"
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
            />
            <input
              type="text"
              required
              value={medicalMetricValue}
              onChange={(e) => setMedicalMetricValue(e.target.value)}
              placeholder="Exact value from report"
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
            />
            <input
              type="text"
              value={medicalMetricUnit}
              onChange={(e) => setMedicalMetricUnit(e.target.value)}
              placeholder="Unit (e.g., ng/mL)"
              className="rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
            />
          </div>

          <input
            type="text"
            value={medicalNotes}
            onChange={(e) => setMedicalNotes(e.target.value)}
            placeholder="Clinician notes or reference range (optional)"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Verified Entry
            </button>
          </div>
        </form>
      )}

      {/* Recorded History */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-semibold text-white">
          {tab === 'self_reported' ? 'Recent Self-Reported Entries' : 'Saved Medical Records'}
        </h3>
        {visibleEntries.length === 0 ? (
          <EmptyState
            icon={tab === 'self_reported' ? <HeartPulse className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
            title="No entries logged yet"
            description="Entries you save remain private inside your browser's local IndexedDB storage."
          />
        ) : (
          <div className="space-y-2.5">
            {visibleEntries.map((entry) => (
              <div
                key={entry.id}
                className="surface-card flex flex-wrap items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-semibold text-white">
                      {entry.date}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-medium uppercase ${
                        entry.entrySource === 'verified_medical'
                          ? 'border border-teal-500/30 bg-teal-500/10 text-teal-300'
                          : 'border border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {entry.entrySource === 'verified_medical' ? 'Verified Medical' : 'Self-Reported'}
                    </span>
                  </div>
                  {entry.entrySource === 'self_reported' ? (
                    <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                      {entry.sleepHours !== null && <span>Sleep: {entry.sleepHours}h (Q{entry.sleepQuality}/5)</span>}
                      {entry.energyLevel !== null && <span>Energy: {entry.energyLevel}/5</span>}
                      {entry.mood && <span className="capitalize">Mood: {entry.mood}</span>}
                      {entry.hydrationLiters !== null && <span>Water: {entry.hydrationLiters}L</span>}
                      {entry.movementDone && <span className="text-[var(--accent)]">Movement ✓</span>}
                      {entry.recoveryRoutineDone && <span className="text-teal-300">Recovery ✓</span>}
                    </div>
                  ) : (
                    <div className="text-sm font-medium text-slate-100">
                      {entry.medicalMetricLabel}:{' '}
                      <span className="font-mono-num text-teal-300">
                        {entry.medicalMetricValue} {entry.medicalMetricUnit}
                      </span>
                      {entry.medicalProvider && (
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          ({entry.medicalProvider})
                        </span>
                      )}
                    </div>
                  )}
                  {(entry.notes || entry.movementNotes) && (
                    <p className="text-xs text-slate-500">
                      {[entry.movementNotes, entry.notes].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteWellbeingEntry(entry.id)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                  title="Delete entry"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
