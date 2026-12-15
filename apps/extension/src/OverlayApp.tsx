import React, { useEffect, useState } from 'react';
import {
  COMMUNICATION_CONTEXTS,
  SAY_IT_BETTER_OUTCOMES,
  type CommunicationContext,
  type SayItBetterOutcome,
  type TransformResponse,
  type WritingAction,
} from '../../../packages/shared-types/index';

export interface OverlayState {
  open: boolean;
  loading: boolean;
  errorMsg: string | null;
  originalText: string;
  incomingText: string | null;
  action: WritingAction;
  outcome: SayItBetterOutcome;
  context: CommunicationContext;
  response: TransformResponse | null;
  selectedOptionIdx: number;
  canUndo: boolean;
  canRedo: boolean;
  toast: string | null;
}

export interface OverlayHandlers {
  onSelectAction: (action: WritingAction) => void;
  onSelectOutcome: (outcome: SayItBetterOutcome) => void;
  onSelectContext: (context: CommunicationContext) => void;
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

  useEffect(() => {
    setReducedMotion(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  if (!state.open) return null;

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
          id="vani-close"
          type="button"
          className="vani-btn vani-btn--secondary"
          aria-label="Close helper"
          onClick={handlers.onClose}
        >
          Esc
        </button>
      </div>

      {(state.loading || state.errorMsg || state.response) && (
        <article className="vani-card" aria-live="polite" aria-busy={state.loading}>
          <div className="vani-card-header">
            <span className="vani-card-kicker">
              {state.loading
                ? 'Refining your words…'
                : state.response
                  ? `Understood: ${state.response.detected_language} → ${state.response.target_language}`
                  : 'Vani Helper'}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--vani-ink-muted)' }}>
              Never sends automatically
            </span>
          </div>

          {state.action === 'say_it_better' && (
            <div className="vani-card-strip">
              {SAY_IT_BETTER_OUTCOMES.map((o) => (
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
            ) : (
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
