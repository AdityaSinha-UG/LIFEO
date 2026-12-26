import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  BookOpen,
  FileText,
  Sparkles,
  Check,
} from 'lucide-react';
import { useLifeOS } from '../state/LifeOSContext';
import { NoteEntry } from '../types';
import { toLocalDateString } from '../lib/date';
import { EmptyState } from '../components/ui/Primitives';

const REFLECTION_PROMPTS = [
  'What went well today, even if it was small?',
  'What drained my energy today, and how can I adjust tomorrow?',
  'One priority that will make tomorrow feel like a win:',
  'How am I feeling physically and mentally right now?',
];

export function NotesView() {
  const { notes, saveNote, deleteNote } = useLifeOS();
  const [search, setSearch] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'note' | 'journal'>('all');
  const [activeId, setActiveId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState(toLocalDateString());
  const [draftKind, setDraftKind] = useState<'note' | 'journal'>('journal');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftTags, setDraftTags] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const autoSaveTimer = useRef<number | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterKind !== 'all' && n.kind !== filterKind) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.date.includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notes, search, filterKind]);

  const selectNote = (n: NoteEntry) => {
    setActiveId(n.id);
    setDraftDate(n.date);
    setDraftKind(n.kind);
    setDraftTitle(n.title);
    setDraftContent(n.content);
    setDraftTags(n.tags.join(', '));
    setSaveState('idle');
  };

  const startNew = (kind: 'note' | 'journal') => {
    setActiveId(null);
    setDraftDate(toLocalDateString());
    setDraftKind(kind);
    setDraftTitle('');
    setDraftContent('');
    setDraftTags('');
    setSaveState('idle');
  };

  // Debounced auto-save for existing notes or non-empty drafts
  useEffect(() => {
    if (!draftTitle.trim() && !draftContent.trim()) return;
    if (autoSaveTimer.current) window.clearTimeout(autoSaveTimer.current);
    setSaveState('saving');
    autoSaveTimer.current = window.setTimeout(async () => {
      const saved = await saveNote(
        {
          id: activeId ?? undefined,
          date: draftDate,
          kind: draftKind,
          title: draftTitle,
          content: draftContent,
          tags: draftTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        },
        true
      );
      if (!activeId) setActiveId(saved.id);
      setSaveState('saved');
    }, 650);

    return () => {
      if (autoSaveTimer.current) window.clearTimeout(autoSaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftTitle, draftContent, draftDate, draftKind, draftTags]);

  const handleManualSave = async () => {
    if (!draftTitle.trim() && !draftContent.trim()) return;
    const saved = await saveNote(
      {
        id: activeId ?? undefined,
        date: draftDate,
        kind: draftKind,
        title: draftTitle,
        content: draftContent,
        tags: draftTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      },
      false
    );
    setActiveId(saved.id);
    setSaveState('saved');
  };

  const handleDelete = async (id: string) => {
    await deleteNote(id);
    if (activeId === id) startNew('journal');
  };

  const insertPrompt = (prompt: string) => {
    setDraftKind('journal');
    setDraftContent((prev) => (prev ? `${prev}\n\n${prompt}\n` : `${prompt}\n`));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">My Notes</h1>
          <p className="mt-1 text-sm text-slate-400">
            Private notes &amp; daily journal entries — auto-saved locally on this device.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => startNew('journal')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            New Journal
          </button>
          <button
            type="button"
            onClick={() => startNew('note')}
            className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            New Note
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left List */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, dates, tags..."
              className="w-full rounded-xl border border-white/10 bg-[#10141A] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5">
            {(['all', 'journal', 'note'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKind(k)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] capitalize transition ${
                  filterKind === k
                    ? 'accent-soft'
                    : 'border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No notes found"
              description="Start typing in the editor to auto-save your first note or daily journal entry."
            />
          ) : (
            <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
              {filteredNotes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    activeId === n.id
                      ? 'border-[var(--accent-border)] bg-[var(--accent-muted)]'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-100">
                      {n.title}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(n.id);
                      }}
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                      aria-label="Delete note"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                    <span className="font-mono-num">{n.date}</span>
                    <span className="uppercase">{n.kind}</span>
                  </div>
                  {n.content && (
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-500">{n.content}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Right Editor */}
        <section className="surface-card space-y-4 rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={draftKind}
                onChange={(e) => setDraftKind(e.target.value as 'note' | 'journal')}
                className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="journal">Daily Journal</option>
                <option value="note">Note</option>
              </select>
              <input
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0B0E12] px-2.5 py-1.5 text-xs text-slate-200"
              />
            </div>

            <div className="flex items-center gap-2">
              {saveState === 'saving' && (
                <span className="text-[11px] text-slate-400">Saving…</span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)]">
                  <Check className="h-3 w-3" />
                  Saved
                </span>
              )}
              <button
                type="button"
                onClick={handleManualSave}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[var(--accent-border)]"
              >
                Save
              </button>
            </div>
          </div>

          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder={draftKind === 'journal' ? `Journal • ${draftDate}` : 'Note title...'}
            className="w-full bg-transparent font-display text-xl font-bold text-white placeholder:text-slate-600 focus:outline-none"
          />

          <textarea
            rows={12}
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            placeholder="Write freely — auto-saves privately in your browser..."
            className="w-full resize-none rounded-xl border border-white/[0.07] bg-[#0B0E12] p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />

          <input
            type="text"
            value={draftTags}
            onChange={(e) => setDraftTags(e.target.value)}
            placeholder="Tags (comma separated, e.g., reflection, study, ideas)"
            className="w-full rounded-xl border border-white/[0.07] bg-[#0B0E12] px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />

          {/* Reflection Prompts */}
          <div className="border-t border-white/[0.06] pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3 w-3 text-[var(--accent)]" />
              Daily Reflection Prompts
            </div>
            <div className="flex flex-wrap gap-2">
              {REFLECTION_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => insertPrompt(p)}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5 text-left text-[11px] text-slate-300 transition hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                >
                  + {p}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
