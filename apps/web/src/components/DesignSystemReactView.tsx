import React, { useState } from 'react';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { ShinyText } from './reactbits/ShinyText';

type DirectionKey = 'A' | 'B' | 'C';

const DIRECTIONS: Record<
  DirectionKey,
  {
    name: string;
    subtitle: string;
    score: string;
    pillLabel: string;
    previewBg: string;
    previewInk: string;
    accent: string;
    sampleQuote: string;
  }
> = {
  A: {
    name: 'Direction A · Minimal & Invisible',
    subtitle: 'Monochrome hairline floating toolbar with Swiss-grid settings.',
    score: 'Usability 4.4 · Differentiation 3.2',
    pillLabel: 'Quiet Utility',
    previewBg: '#FFFFFF',
    previewInk: '#111111',
    accent: '#18181B',
    sampleQuote: 'Sir, I will not be able to submit tomorrow’s assignment due to pending work.',
  },
  B: {
    name: 'Direction B · Premium Creative Companion (Chosen)',
    subtitle: 'Warm parchment & terracotta ink, human outcome labels, high contrast, 44px+ mobile ergonomics.',
    score: 'Usability 4.9 · Differentiation 4.9',
    pillLabel: 'Recommended System',
    previewBg: '#FAF6EE',
    previewInk: '#1E1915',
    accent: '#B34222',
    sampleQuote:
      'Dear Professor, I had a viral fever and still have some pending work. Could I please submit tomorrow’s assignment a day late?',
  },
  C: {
    name: 'Direction C · Intelligent Workspace',
    subtitle: 'Dense command ribbon with code-mix highlighting and per-site routing matrix.',
    score: 'Usability 3.8 · Power Control 4.7',
    pillLabel: 'Power Deck',
    previewBg: '#F8FAFC',
    previewInk: '#0F172A',
    accent: '#2563EB',
    sampleQuote: '[hi-Latn → en-IN] Dear Professor, requesting a one-day extension due to viral fever.',
  },
};

export function DesignSystemReactView() {
  const [direction, setDirection] = useState<DirectionKey>('B');
  const [activeChip, setActiveChip] = useState<'more_polite' | 'softer' | 'shorter'>('more_polite');
  const [switchMixed, setSwitchMixed] = useState(true);
  const [simLoading, setSimLoading] = useState(false);

  const info = DIRECTIONS[direction];

  return (
    <section className="space-y-6" aria-label="Design System and Explorations">
      <div>
        <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase text-vani-terracotta">
          React Design Lab · <ShinyText text="Direction B Tokens" />
        </span>
        <h2 className="mt-2 font-editorial text-2xl font-normal">
          Explorations &amp; Component State Matrix (React)
        </h2>
        <p className="mt-1 text-sm text-vani-inkSoft">
          Consolidated into lightweight React TSX components—replacing static HTML prototypes while preserving all WCAG AA tokens and interaction states.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['A', 'B', 'C'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={direction === key}
            onClick={() => setDirection(key)}
            className={`vani-chip ${direction === key ? 'is-active' : ''}`}
          >
            Direction {key}
          </button>
        ))}
      </div>

      <SpotlightCard
        className="rounded-vaniLg border border-[var(--vani-border)] p-6 shadow-[var(--vani-shadow-card)]"
        style={{ background: info.previewBg, color: info.previewInk }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase"
              style={{ background: info.accent, color: '#FFFFFF' }}
            >
              {info.pillLabel}
            </span>
            <h3 className="mt-2 font-editorial text-xl font-medium">{info.name}</h3>
            <p className="text-sm opacity-80">{info.subtitle}</p>
          </div>
          <span className="text-xs font-semibold opacity-75">{info.score}</span>
        </div>

        <blockquote
          className="mt-4 border-l-4 pl-4 font-editorial text-lg"
          style={{ borderColor: info.accent }}
        >
          “{info.sampleQuote}”
        </blockquote>
      </SpotlightCard>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6">
          <h3 className="font-semibold">Component States (Live Interactive)</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="vani-btn vani-btn--primary" onClick={() => setSimLoading((s) => !s)}>
              {simLoading ? 'Stop Loading' : 'Simulate Loading'}
            </button>
            <button type="button" className="vani-btn vani-btn--confirm">
              Use This
            </button>
            <button type="button" className={`vani-btn vani-btn--primary ${simLoading ? 'is-loading' : ''}`}>
              {simLoading && <span className="vani-spinner" aria-hidden="true" />}
              {simLoading ? 'Refining…' : 'Say It Better'}
            </button>
            <button type="button" className="vani-btn vani-btn--secondary is-error">
              Error Retry
            </button>
            <button type="button" className="vani-btn vani-btn--secondary" disabled>
              Disabled
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {(
              [
                ['more_polite', 'More Polite'],
                ['softer', 'Softer'],
                ['shorter', 'Shorter'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={activeChip === k}
                onClick={() => setActiveChip(k)}
                className={`vani-chip ${activeChip === k ? 'is-active' : ''}`}
              >
                {label}
              </button>
            ))}

            <label className="vani-switch">
              <input
                type="checkbox"
                checked={switchMixed}
                onChange={(e) => setSwitchMixed(e.target.checked)}
                aria-label="Toggle showcase mixed language"
              />
              <span className="vani-switch-track" />
            </label>
          </div>

          {simLoading && (
            <div className="space-y-2 pt-2" aria-busy="true">
              <div className="vani-skeleton w-11/12" />
              <div className="vani-skeleton w-2/3" />
            </div>
          )}
        </div>

        <div className="space-y-3 rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6">
          <h3 className="font-semibold">Mobile 390px Ergonomics Preview</h3>
          <div className="mx-auto max-w-[340px] rounded-2xl border-2 border-[var(--vani-border-strong)] bg-vani-canvas p-4">
            <div className="flex justify-between text-[11px] font-semibold text-vani-inkMuted">
              <span>9:41</span>
              <span>WhatsApp · Society Group</span>
              <span>100%</span>
            </div>
            <div className="mt-3 rounded-xl bg-vani-surface p-3 text-xs text-vani-inkSoft">
              “Kulkarni ji, please send Sunday water tank notice in English.”
            </div>
            <div className="mt-3 rounded-xl border border-[var(--vani-border)] bg-vani-surface p-3">
              <div className="vani-label-caps">Clear &amp; Polite (44px+ touch targets)</div>
              <p className="mt-1 font-editorial text-sm">
                Dear Neighbors, please note that water tank cleaning is scheduled for Sunday at 9:00 AM. Kindly cooperate.
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="vani-btn vani-btn--confirm flex-1">
                  Use This
                </button>
                <button type="button" className="vani-btn vani-btn--secondary">
                  In Hindi
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
