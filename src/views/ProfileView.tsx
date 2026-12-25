import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Bell,
  Trophy,
  Palette,
  HardDrive,
  Play,
  Sliders,
  Check,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { ACCENT_THEMES, AVATAR_OPTIONS } from '../theme/tokens';
import { AccentThemeKey } from '../types';
import { XPBar, PlayerAvatar } from '../components/ui/Primitives';
import { requestNotificationPermission, showLocalNotification } from '../lib/notifications';

export function ProfileView() {
  const {
    profile,
    quests,
    xpEvents,
    levelProgress,
    achievements,
    updateProfile,
    exportBackupJson,
    importBackupJson,
    loadDemoMode,
    resetAllData,
    pushToast,
  } = useLifeOS();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState(profile.username);
  const [baseThreshold, setBaseThreshold] = useState(profile.xpConfig.baseThreshold);
  const [thresholdStep, setThresholdStep] = useState(profile.xpConfig.thresholdStep);
  const [xpPerTask, setXpPerTask] = useState(profile.xpConfig.xpPerTask);

  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) ?? AVATAR_OPTIONS[0];
  const mainQuests = quests.filter((q) => q.questType === 'main');

  const handleSaveName = async () => {
    if (!usernameDraft.trim()) return;
    await updateProfile({ username: usernameDraft.trim() });
    pushToast({ title: 'Profile updated', tone: 'success' });
  };

  const handleSaveXpConfig = async () => {
    await updateProfile({
      xpConfig: {
        xpPerTask: Math.max(1, Number(xpPerTask) || 1),
        baseThreshold: Math.max(5, Number(baseThreshold) || 15),
        thresholdStep: Math.max(0, Number(thresholdStep) || 5),
      },
    });
    pushToast({ title: 'XP progression updated', tone: 'success' });
  };

  const handleExport = async () => {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Backup exported', tone: 'success' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
    } catch {
      pushToast({ title: 'Failed to restore backup', detail: 'Invalid JSON backup file.', tone: 'error' });
    }
    e.target.value = '';
  };

  const handleToggleNotifications = async () => {
    if (profile.notificationsEnabled) {
      await updateProfile({ notificationsEnabled: false });
      pushToast({ title: 'Notifications disabled', tone: 'info' });
      return;
    }
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      await updateProfile({ notificationsEnabled: true });
      showLocalNotification('LIFEO', 'Local reminders are now enabled.');
      pushToast({ title: 'Notifications enabled', tone: 'success' });
    } else {
      pushToast({
        title: 'Notification permission unavailable',
        detail: 'You can enable it in your browser site settings.',
        tone: 'warning',
      });
    }
  };

  const handleReset = async () => {
    await resetAllData();
    setConfirmReset(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Local player profile stored entirely on this device/browser (no cloud login required).
        </p>
      </div>

      {/* Player Card */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <PlayerAvatar
            src={avatar.imageSrc}
            alt={profile.username}
            glyph={avatar.glyph}
            bg={avatar.bg}
            size="xl"
            className="border-[var(--accent-border)] shadow-lg"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-white">{profile.username}</h2>
              <span className="accent-soft font-mono-num rounded-lg px-2.5 py-0.5 text-xs font-bold">
                LVL {levelProgress.level}
              </span>
              {profile.isDemoMode && (
                <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                  Demo Mode
                </span>
              )}
            </div>
            <div className="max-w-md">
              <div className="mb-1 flex justify-between font-mono-num text-xs text-slate-400">
                <span>{levelProgress.totalXp} XP total</span>
                <span>
                  {levelProgress.xpIntoCurrentLevel}/{levelProgress.xpRequiredForNextLevel} to LVL{' '}
                  {levelProgress.level + 1}
                </span>
              </div>
              <XPBar percent={levelProgress.progressPercent} height={8} />
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <HardDrive className="h-3.5 w-3.5" />
              Stored locally in browser IndexedDB. Use backup export to move data across devices.
            </p>
          </div>
        </div>

        {/* Name & Avatar Controls */}
        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-white/[0.06] pt-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Username</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-[#0B0E12] px-3.5 py-2 text-sm text-slate-100 focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="accent-btn rounded-xl px-4 py-2 text-xs"
              >
                Save
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Avatar Emblem</label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateProfile({ avatarId: opt.id })}
                  className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border bg-gradient-to-br ${opt.bg} text-base transition ${
                    profile.avatarId === opt.id
                      ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                      : 'border-white/10 opacity-75 hover:opacity-100'
                  }`}
                  title={opt.label}
                >
                  {opt.imageSrc ? (
                    <img
                      src={opt.imageSrc}
                      alt={opt.label}
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    opt.glyph
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Quests & Achievements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="surface-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Trophy className="h-4 w-4 text-[var(--accent)]" />
            <span>Achievements ({achievements.filter((a) => a.unlockedAt).length}/{achievements.length})</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {achievements.map((a) => {
              const unlocked = Boolean(a.unlockedAt);
              return (
                <div
                  key={a.id}
                  className={`rounded-xl border p-3 ${
                    unlocked
                      ? 'border-[var(--accent-border)] bg-[var(--accent-muted)]'
                      : 'border-white/[0.06] bg-white/[0.02] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">{a.title}</span>
                    {unlocked && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{a.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="surface-card space-y-4 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Palette className="h-4 w-4 text-[var(--accent)]" />
            <span>Theme &amp; XP Thresholds</span>
          </div>

          {/* Accent Theme */}
          <div>
            <div className="mb-2 text-xs text-slate-400">Accent Color</div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ACCENT_THEMES) as AccentThemeKey[]).map((key) => {
                const pal = ACCENT_THEMES[key];
                const selected = profile.accentTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateProfile({ accentTheme: key })}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                      selected
                        ? 'border-white/30 bg-white/10 text-white'
                        : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: pal.primary }} />
                    {pal.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Configurable XP */}
          <div className="border-t border-white/[0.06] pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Sliders className="h-3.5 w-3.5" />
              <span>Level Progression Formula (default: 15, +20, +25, +30…)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] text-slate-500">
                XP / task
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={xpPerTask}
                  onChange={(e) => setXpPerTask(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
                />
              </label>
              <label className="text-[11px] text-slate-500">
                Lvl 1→2 XP
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={baseThreshold}
                  onChange={(e) => setBaseThreshold(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
                />
              </label>
              <label className="text-[11px] text-slate-500">
                Step / lvl
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={thresholdStep}
                  onChange={(e) => setThresholdStep(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-100"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleSaveXpConfig}
              className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
            >
              Update XP Rules
            </button>
          </div>
        </section>
      </div>

      {/* Notifications, Backup & Data Management */}
      <section className="surface-card space-y-4 rounded-2xl p-5">
        <h3 className="font-display text-base font-semibold text-white">
          Preferences &amp; Data Management
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleNotifications}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
          >
            <Bell className="h-4 w-4 text-[var(--accent)]" />
            {profile.notificationsEnabled ? 'Notifications: On' : 'Enable Notifications'}
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
          >
            <Download className="h-4 w-4 text-sky-400" />
            Export Backup (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
          >
            <Upload className="h-4 w-4 text-emerald-400" />
            Restore Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={loadDemoMode}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
          >
            <Play className="h-4 w-4" />
            Load Demo Mode
          </button>
        </div>

        {/* XP History Preview */}
        {xpEvents.length > 0 && (
          <div className="border-t border-white/[0.06] pt-4">
            <div className="mb-2 text-xs font-medium text-slate-400">
              Recent XP History ({xpEvents.length} total awards • {mainQuests.length} main quests)
            </div>
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {[...xpEvents]
                .sort((a, b) => b.awardedAt.localeCompare(a.awardedAt))
                .slice(0, 10)
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-1.5 text-xs"
                  >
                    <span className="truncate text-slate-300">{ev.taskTitle}</span>
                    <span className="font-mono-num shrink-0 pl-3 text-[var(--accent)]">
                      +{ev.amount} XP • {ev.taskDate}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Reset with confirmation */}
        <div className="border-t border-white/[0.06] pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Application Data
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3">
              <span className="text-xs text-rose-200">
                This permanently clears all local tasks, quests, XP, and wellbeing entries.
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
