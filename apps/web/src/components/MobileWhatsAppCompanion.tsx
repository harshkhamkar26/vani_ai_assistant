import React, { useState } from 'react';
import type {
  CommunicationContext,
  SayItBetterOutcome,
  TransformResponse,
  UserPreferences,
} from '../../../../packages/shared-types/index';
import { VaniApiError, VaniClient } from '../../../../packages/sdk-client/index';
import { SpotlightCard } from './reactbits/SpotlightCard';

interface MobileWhatsAppCompanionProps {
  client: VaniClient;
  prefs: UserPreferences;
  initialText?: string;
}

const MOBILE_TONES: ReadonlyArray<{ id: SayItBetterOutcome; label: string }> = [
  { id: 'more_polite', label: 'Polite' },
  { id: 'softer', label: 'Softer' },
  { id: 'warmer', label: 'Warmer' },
  { id: 'more_confident', label: 'Confident' },
  { id: 'firmer', label: 'Firmer' },
  { id: 'shorter', label: 'Short' },
];

export function MobileWhatsAppCompanion({
  client,
  prefs,
  initialText = '',
}: MobileWhatsAppCompanionProps) {
  const [draft, setDraft] = useState(
    initialText || 'kal thoda urgent kaam hai, meeting shaam ko rakh sakte hain kya'
  );
  const [targetLang, setTargetLang] = useState<'en-IN' | 'hi-Latn' | 'hi'>('hi-Latn');
  const [context, setContext] = useState<CommunicationContext>('colleague');
  const [activeTone, setActiveTone] = useState<SayItBetterOutcome>('softer');
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<TransformResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function pasteFromClipboard() {
    setErrMsg(null);
    if (!navigator.clipboard?.readText) {
      setNotice('Long-press inside the box below and tap Paste.');
      return;
    }
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (!clip) {
        setNotice('Clipboard is empty—copy your WhatsApp text first.');
        return;
      }
      setDraft(clip);
      setNotice('Pasted from WhatsApp clipboard! Now pick a tone chip.');
    } catch {
      setNotice('Browser blocked auto-paste—long-press the text box and tap Paste.');
    }
  }

  async function runQuickTone(nextTone: SayItBetterOutcome) {
    if (!draft.trim()) return;
    setActiveTone(nextTone);
    setLoading(true);
    setErrMsg(null);
    setNotice(null);
    try {
      const out = await client.transform({
        text: draft,
        action: 'say_it_better',
        outcome: nextTone,
        context,
        target_language: targetLang,
        thinking_language: prefs.thinking_language,
        regional_variety: prefs.regional_variety,
        preserve_mixed_language: targetLang === 'hi-Latn',
        style_preference: prefs.tone_preference,
        variant_count: 3,
        client_platform: 'web_dashboard',
      });
      setRes(out);
    } catch (err) {
      setErrMsg(err instanceof VaniApiError ? err.message : 'Network error—please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function copyResultForWhatsApp() {
    if (!res?.primary.text) return;
    try {
      await navigator.clipboard?.writeText(res.primary.text);
      setNotice('Copied! Switch back to your WhatsApp window and tap Paste.');
    } catch {
      setNotice('Select the text below and tap Copy.');
    }
  }

  const whatsappDeepLink = res?.primary.text
    ? `https://wa.me/?text=${encodeURIComponent(res.primary.text)}`
    : null;

  return (
    <section className="space-y-6" aria-label="Phone and WhatsApp Floating Companion">
      <div>
        <h1 className="font-editorial text-2xl font-normal sm:text-3xl">
          Phone &amp; WhatsApp Floating Mode
        </h1>
        <p className="mt-1 text-sm text-vani-inkSoft">
          Keep WhatsApp open in Split-Screen / Pop-up Floating View, paste or speak your Hinglish draft, and send the polished version straight back.
        </p>
      </div>

      <SpotlightCard className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-4 shadow-[var(--vani-shadow-card)] sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="vani-btn vani-btn--secondary"
            onClick={pasteFromClipboard}
          >
            Paste from WhatsApp
          </button>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reply language">
            {(
              [
                ['hi-Latn', 'Hinglish'],
                ['en-IN', 'English'],
                ['hi', 'Hindi'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={targetLang === code}
                onClick={() => setTargetLang(code)}
                className={`vani-chip ${targetLang === code ? 'is-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label htmlFor="wa-mobile-draft" className="sr-only">
          WhatsApp message draft
        </label>
        <textarea
          id="wa-mobile-draft"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type Hinglish or paste copied WhatsApp message..."
          className="w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3 text-sm text-vani-ink"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-vani-inkMuted">To:</span>
          {(
            [
              ['friend', 'Friend'],
              ['colleague', 'Colleague'],
              ['client', 'Client'],
              ['professor', 'Sir / Prof'],
              ['family', 'Family'],
            ] as const
          ).map(([ctx, label]) => (
            <button
              key={ctx}
              type="button"
              aria-pressed={context === ctx}
              onClick={() => setContext(ctx)}
              className={`vani-chip ${context === ctx ? 'is-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-vani-inkMuted">1-Tap Style:</span>
          {MOBILE_TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={loading || !draft.trim()}
              aria-pressed={activeTone === t.id}
              onClick={() => runQuickTone(t.id)}
              className={`vani-chip ${activeTone === t.id ? 'is-active' : ''}`}
            >
              {loading && activeTone === t.id ? 'Refining…' : t.label}
            </button>
          ))}
        </div>

        {errMsg && (
          <div className="vani-alert-error mt-3" role="alert">
            <span>{errMsg}</span>
          </div>
        )}

        {res && (
          <div className="mt-4 space-y-3 rounded-vaniMd border border-[var(--vani-border-strong)] bg-[var(--vani-accent-confirm-soft)] p-4 text-[var(--vani-accent-confirm-soft-fg)]">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{res.primary.label} ({res.target_language})</span>
              <span>{res.provider} · {res.latency_ms}ms</span>
            </div>
            <p className="text-base font-medium leading-relaxed">{res.primary.text}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="vani-btn vani-btn--confirm"
                onClick={copyResultForWhatsApp}
              >
                Copy &amp; Back to WhatsApp
              </button>
              {whatsappDeepLink && (
                <a
                  href={whatsappDeepLink}
                  target="_blank"
                  rel="noreferrer"
                  className="vani-btn vani-btn--primary"
                >
                  Send in WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
        {notice && <p className="mt-2 text-xs font-semibold text-vani-sage">{notice}</p>}
      </SpotlightCard>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-4 text-sm">
          <h2 className="font-semibold text-vani-ink">1. Floating Window over WhatsApp (Now)</h2>
          <p className="mt-1 text-xs leading-relaxed text-vani-inkSoft">
            Install Vani in Chrome (<strong>⋮ → Add to Home screen</strong>). Open WhatsApp, swipe Recents, tap Vani icon → <strong>Pop-up view / Split screen</strong>. Both stay open together.
          </p>
        </div>
        <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-4 text-sm">
          <h2 className="font-semibold text-vani-ink">2. Android Select-Text Menu</h2>
          <p className="mt-1 text-xs leading-relaxed text-vani-inkSoft">
            Select any text right inside WhatsApp and tap <strong>Share → Vani AI</strong> (PWA Share Target), or install our Android APK (`ACTION_PROCESS_TEXT` + Keyboard IME).
          </p>
        </div>
        <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-4 text-sm">
          <h2 className="font-semibold text-vani-ink">3. WhatsApp Web on Mobile</h2>
          <p className="mt-1 text-xs leading-relaxed text-vani-inkSoft">
            Using <strong>Kiwi Browser</strong> or <strong>Edge Canary</strong> on Android, load `apps/extension/dist` so the Vani floating pill renders directly inside the WhatsApp Web chat input.
          </p>
        </div>
      </div>
    </section>
  );
}
