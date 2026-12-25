import React, { useState } from 'react';
import { Send, Check, AlertCircle, Terminal, Info, RotateCcw } from 'lucide-react';
import { Modal } from './ui/Primitives';
import { useLifeOS } from '../state/LifeOSContext';
import { localCommandProvider } from '../engine/commandParser';
import { CommandParseResult, ProposedAction } from '../types';
import { generateId } from '../lib/validation';

const EXAMPLE_PROMPTS = [
  'My college schedule has changed. I now have more free time in the evening. Move my Japanese learning session to evening and add time for DSA.',
  'Create main quest: Clear JLPT N5',
  'Create side quest: Apply for internships',
  'Add task: Solve 2 array problems 40 min',
  'Create routine: Evening walk 20 min',
];

export function CommandCenterModal() {
  const {
    commandModalOpen,
    commandModalMode,
    closeCommandModal,
    profile,
    quests,
    routines,
    tasks,
    selectedDate,
    applyProposedActions,
    saveCommandLog,
  } = useLifeOS();

  const [input, setInput] = useState('');
  const [parseResult, setParseResult] = useState<CommandParseResult | null>(null);
  const [draftActions, setDraftActions] = useState<ProposedAction[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleAnalyze = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const text = (overrideText ?? input).trim();
    if (!text) return;
    setStatusMessage(null);
    const result = await localCommandProvider.parse(
      text,
      { profile, quests, routines, tasks, selectedDate },
      commandModalMode
    );
    setParseResult(result);
    setDraftActions(result.actions);
  };

  const toggleAction = (id: string) => {
    setDraftActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a))
    );
  };

  const handleApply = async () => {
    const selected = draftActions.filter((a) => a.selected);
    if (selected.length === 0) return;
    const confirmations = await applyProposedActions(draftActions);
    const summary = confirmations.join(' ');
    setStatusMessage(summary);
    await saveCommandLog({
      id: generateId('cmd'),
      input: input.trim(),
      status: 'applied',
      summary,
      timestamp: new Date().toISOString(),
      proposedActions: selected,
    });
    setParseResult(null);
    setDraftActions([]);
    setInput('');
  };

  const handleReset = () => {
    setParseResult(null);
    setDraftActions([]);
    setStatusMessage(null);
    setInput('');
  };

  return (
    <Modal
      open={commandModalOpen}
      onClose={closeCommandModal}
      title={commandModalMode === 'edit_life' ? 'Edit My Routine' : 'Action Command Centre'}
      subtitle="Structured offline action interface — review proposed changes before committing."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Honest Transparency Banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-[11px] text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>
            Running <strong className="text-slate-200">{localCommandProvider.label}</strong> (no paid API, no cloud dependency).
            Supported actions: tasks, routines, quests, habits, and schedule updates. Unsupported instructions are explicitly flagged.
          </span>
        </div>

        {/* Input Form */}
        <form onSubmit={handleAnalyze} className="space-y-3">
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe a change, e.g. 'My college schedule changed, I have more free time in the evening. Move my Japanese routine to evening and add time for DSA.'"
            className="w-full rounded-xl border border-white/10 bg-[#0B0E12] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Terminal className="h-3.5 w-3.5" />
              <span>Action interface — concise confirmations only</span>
            </div>
            <div className="flex items-center gap-2">
              {(parseResult || input) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-400 hover:bg-white/5 hover:text-slate-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                Review Changes
              </button>
            </div>
          </div>
        </form>

        {/* Quick Examples */}
        {!parseResult && !statusMessage && (
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Quick examples
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setInput(ex);
                    void handleAnalyze(undefined, ex);
                  }}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5 text-left text-[11px] text-slate-300 transition hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                >
                  {ex.length > 56 ? ex.slice(0, 56) + '…' : ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result Confirmation */}
        {statusMessage && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Proposed Actions Review */}
        {parseResult && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0D1116] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                {parseResult.intent === 'unsupported' || parseResult.intent === 'clarification' ? (
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                ) : (
                  <Check className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>{parseResult.conciseResponse}</span>
              </div>
              <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
                {parseResult.intent.replace('_', ' ')}
              </span>
            </div>

            {parseResult.clarifyingQuestions.length > 0 && (
              <div className="space-y-1 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                {parseResult.clarifyingQuestions.map((q) => (
                  <p key={q}>• {q}</p>
                ))}
              </div>
            )}

            {draftActions.length > 0 && (
              <div className="space-y-2">
                {draftActions.map((act) => (
                  <label
                    key={act.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                      act.selected
                        ? 'border-[var(--accent-border)] bg-[var(--accent-muted)]'
                        : 'border-white/[0.08] bg-white/[0.02] opacity-70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={act.selected}
                      onChange={() => toggleAction(act.id)}
                      className="mt-1 h-4 w-4 accent-[#A3E635]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-100">{act.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{act.detail}</div>
                    </div>
                  </label>
                ))}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={!draftActions.some((a) => a.selected)}
                    className="accent-btn rounded-xl px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Apply Selected ({draftActions.filter((a) => a.selected).length})
                  </button>
                </div>
              </div>
            )}

            {parseResult.limitationsNote && (
              <p className="text-[11px] text-slate-500">{parseResult.limitationsNote}</p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
