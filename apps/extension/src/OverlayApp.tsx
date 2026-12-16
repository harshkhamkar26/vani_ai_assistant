import React, { useEffect, useState } from 'react';
import {
  COMMUNICATION_CONTEXTS,
  SAY_IT_BETTER_OUTCOMES,
  type CommunicationContext,
  type SayItBetterOutcome,
  type TransformResponse,
  type WritingAction,
} from '../../../packages/shared-types/index';
import type { SmartActionHint } from '../../../packages/editor-adapters/index';

export interface OverlayState {
  open: boolean;
  triggerOnly: boolean;
  loading: boolean;
  errorMsg: string | null;
  originalText: string;
  incomingText: string | null;
  action: WritingAction;
  outcome: SayItBetterOutcome;
  context: CommunicationContext;
  customInstruction: string;
  hint: SmartActionHint | null;
  response: TransformResponse | null;
  selectedOptionIdx: number;
  canUndo: boolean;
  canRedo: boolean;
  toast: string | null;
}

export interface OverlayHandlers {
  onOpenFromLauncher: () => void;
  onQuickChip: (action: WritingAction, outcome: SayItBetterOutcome) => void;
  onSelectAction: (action: WritingAction) => void;
  onSelectOutcome: (outcome: SayItBetterOutcome) => void;
  onSelectContext: (context: CommunicationContext) => void;
  onChangeCustomInstruction: (val: string) => void;
  onSelectVariant: (idx: number) => void;
  onReplace: () => void;
  onCopy: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onRetry: () => void;
  onClose: () => void;
}

interface OverlayAppProps {
  state: OverlayState;
  handlers: OverlayHandlers;
}

export function OverlayApp({ state, handlers }: OverlayAppProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  if (!state.open && !state.triggerOnly) return null;

  if (state.triggerOnly && !state.open) {
    return (
      <div className="vani-root vani-overlay" style={{ gap: '6px' }}>
        <div
          className="vani-toolbar"
          role="toolbar"
          aria-label="Vani instant chat actions"
          style={{ padding: '4px 8px', gap: '4px', boxShadow: 'var(--vani-shadow-card)' }}
        >
          <button
            id="vani-float-launcher"
            type="button"
            className="vani-btn vani-btn--primary"
            aria-label="Open Vani writing companion"
            onClick={handlers.onOpenFromLauncher}
            style={{ borderRadius: '9999px', minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}
          >
            {state.hint?.label ? `Vani · ${state.hint.label.replace(/^Suggested:\s*/i, '')}` : 'Vani'}
          </button>
          {(
            [
              ['Polite', 'say_it_better', 'more_polite'],
              ['Softer', 'say_it_better', 'softer'],
              ['Confident', 'say_it_better', 'more_confident'],
              ['Reply', 'generate_reply', 'more_polite'],
            ] as const
          ).map(([lbl, act, out]) => (
            <button
              key={lbl}
              type="button"
              className="vani-chip"
              onClick={() => handlers.onQuickChip(act, out)}
              style={{ minHeight: '30px', padding: '2px 10px', fontSize: '12px' }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const options = state.response ? [state.response.primary, ...state.response.alternatives] : [];
  const chosen = options[state.selectedOptionIdx] ?? state.response?.primary;

  return (
    <div
      className="vani-root vani-overlay"
      style={{
        transition: reducedMotion ? 'none' : 'opacity var(--vani-duration-fast) var(--vani-ease)',
      }}
    >
      <div
        className={`vani-toolbar ${state.loading ? 'is-loading' : ''} ${state.errorMsg ? 'is-error' : ''}`}
        role="toolbar"
        aria-label="Vani actions"
      >
        {(
          [
            ['say_it_better', 'Say It Better'],
            ['intent_mode', 'From Idea'],
            ['generate_reply', 'Reply'],
            ['fix_grammar', 'Fix'],
            ['translate', 'Translate'],
          ] as const
        ).map(([act, label]) => (
          <button
            key={act}
            type="button"
            className={`vani-btn ${state.action === act ? 'vani-btn--primary' : 'vani-btn--secondary'}`}
            onClick={() => handlers.onSelectAction(act)}
          >
            {label}
          </button>
        ))}

        <select
          id="vani-ctx-select"
          aria-label="Communication context"
          className="vani-context-badge"
          value={state.context}
          onChange={(e) => handlers.onSelectContext(e.target.value as CommunicationContext)}
        >
          {COMMUNICATION_CONTEXTS.map((c) => (
            <option key={c.id} value={c.id}>
              To: {c.label}
            </option>
          ))}
        </select>

        <button
          id="vani-more-btn"
          type="button"
          className="vani-btn vani-btn--secondary"
          aria-expanded={showMore}
          onClick={() => setShowMore((v) => !v)}
        >
          {showMore ? 'Less' : 'More'}
        </button>

        <button
          id="vani-close"
          type="button"
          className="vani-btn vani-btn--secondary"
          aria-label="Close helper"
          onClick={handlers.onClose}
        >
          Esc
        </button>
      </div>

      {showMore && (
        <div
          className="vani-card"
          style={{ padding: '10px 14px', display: 'grid', gap: '8px' }}
          aria-label="More actions and custom instruction"
        >
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                ['shorten', 'Shorten'],
                ['expand', 'Expand'],
                ['simplify', 'Simplify'],
                ['explain', 'Explain'],
                ['voice_polish', 'Clean Spoken Note'],
              ] as const
            ).map(([act, label]) => (
              <button
                key={act}
                type="button"
                className={`vani-chip ${state.action === act ? 'is-active' : ''}`}
                onClick={() => handlers.onSelectAction(act)}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={state.customInstruction}
              onChange={(e) => handlers.onChangeCustomInstruction(e.target.value)}
              placeholder="Optional custom note (e.g. ask for Friday)"
              aria-label="Optional custom instruction"
              style={{
                flex: 1,
                border: '1px solid var(--vani-border-strong)',
                background: 'var(--vani-bg-canvas)',
                color: 'var(--vani-ink-primary)',
                borderRadius: '8px',
                padding: '6px 10px',
                fontSize: '13px',
              }}
            />
            <button
              type="button"
              className="vani-btn vani-btn--primary"
              onClick={() => handlers.onSelectAction('custom')}
            >
              Run
            </button>
          </div>
        </div>
      )}

      {(state.loading || state.errorMsg || state.response || state.hint) && (
        <article className="vani-card" aria-live="polite" aria-busy={state.loading}>
          <div className="vani-card-header">
            <span className="vani-card-kicker">
              {state.loading
                ? 'Refining your words…'
                : state.response
                  ? `Understood: ${state.response.detected_language} → ${state.response.target_language}`
                  : state.hint?.label || 'Vani Helper'}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--vani-ink-muted)' }}>
              Never sends automatically
            </span>
          </div>

          {state.action === 'say_it_better' && (
            <div className="vani-card-strip">
              {SAY_IT_BETTER_OUTCOMES.filter((o) => showMore || o.tier === 'primary').map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`vani-chip ${o.id === state.outcome ? 'is-active' : ''}`}
                  aria-pressed={o.id === state.outcome}
                  onClick={() => handlers.onSelectOutcome(o.id)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {options.length > 1 && (
            <div className="vani-card-strip">
              {options.map((opt, idx) => (
                <button
                  key={`${opt.label}-${idx}`}
                  type="button"
                  className={`vani-chip ${idx === state.selectedOptionIdx ? 'is-active' : ''}`}
                  aria-pressed={idx === state.selectedOptionIdx}
                  onClick={() => handlers.onSelectVariant(idx)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="vani-card-body">
            {state.incomingText && !state.errorMsg && !state.loading && (
              <div>
                <div className="vani-label-caps">Captured Incoming Message (Two-Way)</div>
                <div className="vani-original-text">{state.incomingText}</div>
              </div>
            )}

            {state.errorMsg ? (
              <div className="vani-alert-error" role="alert">
                <span>{state.errorMsg}</span>
                <button
                  id="vani-retry"
                  type="button"
                  className="vani-btn vani-btn--secondary"
                  onClick={handlers.onRetry}
                >
                  Try Again
                </button>
              </div>
            ) : state.loading ? (
              <>
                <div className="vani-skeleton" style={{ width: '92%' }} />
                <div className="vani-skeleton" style={{ width: '74%' }} />
              </>
            ) : state.response ? (
              <>
                <div>
                  <div className="vani-label-caps">What you wrote</div>
                  <div className="vani-original-text">{state.originalText}</div>
                </div>
                <div>
                  <div className="vani-label-caps">Suggested phrasing</div>
                  <div className="vani-suggested-text">{chosen?.text || ''}</div>
                </div>
                {chosen?.reassurance_note && (
                  <div className="vani-reassurance">✓ {chosen.reassurance_note}</div>
                )}
              </>
            ) : (
              <div>
                <div className="vani-label-caps">Selected Text</div>
                <div className="vani-original-text">{state.originalText}</div>
              </div>
            )}
          </div>

          {!state.loading && !state.errorMsg && chosen && (
            <div className="vani-card-footer">
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  id="vani-replace"
                  type="button"
                  className="vani-btn vani-btn--confirm"
                  onClick={handlers.onReplace}
                >
                  Use This
                </button>
                <button
                  id="vani-copy"
                  type="button"
                  className="vani-btn vani-btn--secondary"
                  onClick={handlers.onCopy}
                >
                  Copy
                </button>
                <button
                  id="vani-undo"
                  type="button"
                  className="vani-btn vani-btn--secondary"
                  disabled={!state.canUndo}
                  onClick={handlers.onUndo}
                >
                  Go Back (Undo)
                </button>
                <button
                  id="vani-redo"
                  type="button"
                  className="vani-btn vani-btn--secondary"
                  disabled={!state.canRedo}
                  onClick={handlers.onRedo}
                >
                  Redo
                </button>
              </div>
              {state.toast && (
                <span
                  id="vani-inline-toast"
                  style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--vani-accent-confirm)' }}
                >
                  {state.toast}
                </span>
              )}
            </div>
          )}
        </article>
      )}
    </div>
  );
}
