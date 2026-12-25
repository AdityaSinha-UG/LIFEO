import React, { useState } from 'react';
import {
  Home,
  CalendarDays,
  Swords,
  BarChart3,
  HeartPulse,
  UserCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { NavSection } from '../types';
import { XPBar, PlayerAvatar } from './ui/Primitives';
import { AVATAR_OPTIONS } from '../theme/tokens';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'planner', label: 'Planner', icon: CalendarDays },
  { id: 'quests', label: 'Quests', icon: Swords },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'wellbeing', label: 'Wellbeing', icon: HeartPulse },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
];

export function AppShell({
  children,
  onQuickAddTask,
}: {
  children: React.ReactNode;
  onQuickAddTask: () => void;
}) {
  const {
    activeSection,
    setActiveSection,
    profile,
    levelProgress,
    openCommandModal,
  } = useLifeOS();
  const [collapsed, setCollapsed] = useState(false);

  const avatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) ?? AVATAR_OPTIONS[0];

  return (
    <div className="flex min-h-screen bg-[#090B0E] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen shrink-0 border-r border-white/[0.06] bg-[#0C0F14] transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-4 py-5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <PlayerAvatar
              src="./pfp.jpg"
              alt="LIFEO"
              size="md"
              className="border-[var(--accent-border)]"
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display text-sm font-bold tracking-wide text-white">
                  LIFEO
                </div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                  Local-First OS
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-slate-200"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Demo Mode Indicator */}
        {profile.isDemoMode && !collapsed && (
          <div className="mx-3 mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-300">
            Demo Mode Active — Sample data only
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[var(--accent-muted)] text-[var(--accent)] border border-[var(--accent-border)]'
                    : 'text-slate-400 border border-transparent hover:bg-white/[0.04] hover:text-slate-100'
                } ${collapsed ? 'justify-center px-0' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Command Action */}
        <div className="space-y-2 px-3 pb-3">
          <button
            type="button"
            onClick={() => openCommandModal('edit_life')}
            className={`flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-[var(--accent-border)] hover:text-[var(--accent)] ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            title="Edit my routine"
          >
            <Terminal className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Edit My Routine</span>}
          </button>

          <button
            type="button"
            onClick={onQuickAddTask}
            className={`accent-btn flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            title="Add Task"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Add Task</span>}
          </button>
        </div>

        {/* Mini Player Card */}
        <div className="border-t border-white/[0.06] p-3">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className={`flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition hover:bg-white/[0.04] ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <PlayerAvatar
              src={avatar.imageSrc}
              alt={profile.username}
              glyph={avatar.glyph}
              bg={avatar.bg}
              size="md"
            />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-100">
                    {profile.username}
                  </span>
                  <span className="font-mono-num shrink-0 text-[10px] font-semibold text-[var(--accent)]">
                    LVL {levelProgress.level}
                  </span>
                </div>
                <XPBar percent={levelProgress.progressPercent} height={4} className="mt-1.5" />
                <div className="mt-1 font-mono-num text-[10px] text-slate-500">
                  {levelProgress.totalXp} XP • {levelProgress.xpRequiredForNextLevel - levelProgress.xpIntoCurrentLevel} to next
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#0C0F14]/90 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <PlayerAvatar
              src={avatar.imageSrc}
              alt="LIFEO"
              glyph={avatar.glyph}
              bg={avatar.bg}
              size="sm"
              className="border-[var(--accent-border)]"
            />
            <div>
              <div className="font-display text-sm font-bold text-white">
                LIFEO
              </div>
              <div className="font-mono-num text-[10px] text-slate-400">
                LVL {levelProgress.level} • {levelProgress.totalXp} XP
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openCommandModal('edit_life')}
              className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-slate-300"
              aria-label="Edit routine"
            >
              <Terminal className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onQuickAddTask}
              className="accent-btn rounded-lg p-2"
              aria-label="Add task"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </header>

        {profile.isDemoMode && (
          <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-200 md:hidden">
            Demo Mode Active — Sample records only
          </div>
        )}

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-white/[0.08] bg-[#0C0F14]/95 px-1 py-1.5 backdrop-blur md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                active ? 'text-[var(--accent)]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
