import React, { useEffect, useState } from 'react';
import type {
  CommunicationContext,
  LocalSuggestResponse,
  SayItBetterOutcome,
  TransformResponse,
  UserPreferences,
  WritingAction,
} from '../../../../packages/shared-types/index';
import { VaniApiError, VaniClient } from '../../../../packages/sdk-client/index';
import { SpotlightCard } from './reactbits/SpotlightCard';

interface MobileWhatsAppCompanionProps {
  client: VaniClient;
  prefs: UserPreferences;
  initialText?: string;
}

const KEYBOARD_CONTEXTS: ReadonlyArray<{ id: CommunicationContext; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'friend', label: 'Friend' },
  { id: 'colleague', label: 'Colleague' },
  { id: 'manager', label: 'Manager' },
  { id: 'client', label: 'Client' },
  { id: 'professor', label: 'Prof' },
  { id: 'family', label: 'Family' },
];

const KEYBOARD_LANGS: ReadonlyArray<{ code: string; short: string }> = [
  { code: 'en-IN', short: 'EN' },
  { code: 'hi-Latn', short: 'Hinglish' },
  { code: 'hi', short: 'HI' },
  { code: 'mr', short: 'MR' },
];

const MOBILE_TONES: ReadonlyArray<{
  id: SayItBetterOutcome;
  action: WritingAction;
  label: string;
}> = [
  { id: 'more_polite', action: 'say_it_better', label: 'Polite' },
  { id: 'softer', action: 'say_it_better', label: 'Softer' },
  { id: 'warmer', action: 'say_it_better', label: 'Warmer' },
  { id: 'more_confident', action: 'say_it_better', label: 'Confident' },
  { id: 'firmer', action: 'say_it_better', label: 'Firmer' },
  { id: 'shorter', action: 'shorten', label: 'Short' },
  { id: 'more_polite', action: 'fix_grammar', label: 'Fix' },
];

const QWERTY_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'],
];

function formatWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function MobileWhatsAppCompanion({
  client,
  prefs,
  initialText = '',
}: MobileWhatsAppCompanionProps) {
  const [phoneInput, setPhoneInput] = useState('9321197992');
  const [draft, setDraft] = useState(
    initialText || 'kal report bhej do bahut jaldi chahiye'
  );
  const [langIdx, setLangIdx] = useState(0); // Default EN so user sees clean English conversion immediately
  const [context, setContext] = useState<CommunicationContext>('colleague');
  const [activeTone, setActiveTone] = useState<SayItBetterOutcome>('more_polite');
  const [shiftOn, setShiftOn] = useState(false);
  const [undoDraft, setUndoDraft] = useState<string | null>(null);
  const [localHint, setLocalHint] = useState<LocalSuggestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<TransformResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const selectedLang = KEYBOARD_LANGS[langIdx];

  // Zero-blocking 280ms debounced typing-pause local analysis (mirrors Android IME)
  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 5) {
      setLocalHint(null);
      return;
    }
    const timer = window.setTimeout(() => {
      client
        .suggestLocal({
          text: trimmed,
          context,
          target_language: selectedLang.code,
        })
        .then(setLocalHint)
        .catch(() => {});
    }, 280);
    return () => window.clearTimeout(timer);
  }, [client, draft, context, selectedLang.code]);

  function pressKey(rawKey: string) {
    if (rawKey === '⇧') {
      setShiftOn((s) => !s);
      return;
    }
    if (rawKey === '⌫') {
      setDraft((d) => d.slice(0, -1));
      return;
    }
    if (rawKey === 'Space') {
      setDraft((d) => `${d} `);
      return;
    }
    const ch = shiftOn && /^[a-z]$/.test(rawKey) ? rawKey.toUpperCase() : rawKey;
    setDraft((d) => `${d}${ch}`);
    if (shiftOn) setShiftOn(false);
  }

  async function pasteFromClipboard() {
    setErrMsg(null);
    if (!navigator.clipboard?.readText) {
      setNotice('Long-press inside the message box and tap Paste.');
      return;
    }
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (!clip) {
        setNotice('Clipboard is empty—copy a WhatsApp message first.');
        return;
      }
      setDraft(clip);
      setNotice('Pasted from clipboard! Tap any AI chip below.');
    } catch {
      setNotice('Browser blocked auto-paste—long-press inside the box and tap Paste.');
    }
  }

  async function runQuickTone(nextTone: SayItBetterOutcome, action: WritingAction = 'say_it_better') {
    if (!draft.trim()) return;
    setActiveTone(nextTone);
    setLoading(true);
    setErrMsg(null);
    setNotice(null);
    try {
      const out = await client.transform({
        text: draft,
        action,
        outcome: nextTone,
        context,
        target_language: selectedLang.code,
        thinking_language: prefs.thinking_language,
        regional_variety: prefs.regional_variety,
        preserve_mixed_language: selectedLang.code === 'hi-Latn',
        style_preference: prefs.tone_preference,
        variant_count: 3,
        client_platform: 'android_ime',
      });
      setRes(out);
    } catch (err) {
      setErrMsg(err instanceof VaniApiError ? err.message : 'Network error—please try again.');
    } finally {
      setLoading(false);
    }
  }

  function applySuggestionInBox() {
    if (!res?.primary.text) return;
    setUndoDraft(draft);
    setDraft(res.primary.text);
    setNotice('Replaced in WhatsApp composer! Review and tap Send on WhatsApp.');
  }

  function undoReplacement() {
    if (undoDraft === null) return;
    setDraft(undoDraft);
    setUndoDraft(null);
    setNotice('Restored original draft.');
  }

  const normalizedWa = formatWhatsAppPhone(phoneInput);
  const messageToSend = (res?.primary.text || draft).trim();
  const waMobileLink = messageToSend
    ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent(messageToSend)}`
    : null;
  const waWebLink = messageToSend && normalizedWa
    ? `https://web.whatsapp.com/send?phone=${normalizedWa}&text=${encodeURIComponent(messageToSend)}`
    : null;

  return (
    <section className="space-y-6" aria-label="Phone and WhatsApp Live AI Keyboard">
      <div>
        <h1 className="font-editorial text-2xl font-normal sm:text-3xl">
          WhatsApp &amp; AI Keyboard Live Tester
        </h1>
        <p className="mt-1 text-sm text-vani-inkSoft">
          Type below (or tap the interactive QWERTY keyboard), pick your recipient &amp; tone, preview the grammatical rewrite, and test directly on WhatsApp without leaving flow.
        </p>
      </div>

      <SpotlightCard className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-4 shadow-[var(--vani-shadow-card)] sm:p-6">
        {/* WhatsApp Target Number + Clipboard Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vani-border)] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="wa-phone-input" className="text-xs font-bold uppercase tracking-wider text-vani-inkSoft">
              WhatsApp Number:
            </label>
            <input
              id="wa-phone-input"
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g. 9321197992"
              className="w-36 rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-2.5 py-1 text-sm font-medium text-vani-ink"
            />
            {normalizedWa && (
              <span className="text-xs text-vani-sage">wa.me/{normalizedWa}</span>
            )}
          </div>

          <button
            type="button"
            className="vani-btn vani-btn--secondary"
            style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
            onClick={pasteFromClipboard}
          >
            Paste from WhatsApp
          </button>
        </div>

        {/* Simulated WhatsApp Message Input Box */}
        <label htmlFor="wa-mobile-draft" className="sr-only">
          WhatsApp message draft
        </label>
        <textarea
          id="wa-mobile-draft"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type Hinglish or rough English — e.g. Sir kal nahi aa paunga because tabiyat thodi kharab hai"
          className="w-full rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas p-3 text-sm text-vani-ink"
        />

        {/* Vani AI Keyboard Toolbar */}
        <div className="mt-3 rounded-vaniLg border border-[var(--vani-border)] bg-[var(--vani-bg-subtle)] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-vani-terracotta">
              {localHint
                ? `${localHint.detected_language} (${localHint.latency_ms}ms) · Quick fix ready`
                : 'Keyboard AI Bar Ready'}
            </span>
            <button
              type="button"
              onClick={() => setLangIdx((i) => (i + 1) % KEYBOARD_LANGS.length)}
              className="vani-chip is-active"
              style={{ minHeight: '28px', padding: '2px 10px', fontSize: '11px' }}
            >
              Output: {selectedLang.short} (Tap to switch)
            </button>
          </div>

          {/* Context Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-vani-inkMuted">To:</span>
            {KEYBOARD_CONTEXTS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={context === c.id}
                onClick={() => setContext(c.id)}
                className={`vani-chip ${context === c.id ? 'is-active' : ''}`}
                style={{ minHeight: '28px', padding: '2px 10px', fontSize: '12px' }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* AI Action / Tone Chips */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--vani-border)] pt-2">
            {MOBILE_TONES.map((t, idx) => (
              <button
                key={`${t.label}-${idx}`}
                type="button"
                disabled={loading || !draft.trim()}
                aria-pressed={activeTone === t.id}
                onClick={() => runQuickTone(t.id, t.action)}
                className={`vani-chip ${activeTone === t.id ? 'is-active' : ''}`}
                style={{ minHeight: '30px', padding: '3px 11px', fontSize: '12px' }}
              >
                {loading && activeTone === t.id ? 'Refining…' : t.label}
              </button>
            ))}
          </div>

          {errMsg && (
            <div className="vani-alert-error mt-2" role="alert">
              <span>{errMsg}</span>
            </div>
          )}

          {/* Suggestion Preview + Replace / Undo / Direct WhatsApp Send */}
          {res && (
            <div className="mt-3 space-y-2 rounded-vaniMd border border-[var(--vani-border-strong)] bg-[var(--vani-accent-confirm-soft)] p-3 text-[var(--vani-accent-confirm-soft-fg)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span>
                  {res.primary.label} ({res.target_language})
                </span>
                <span>
                  {res.provider} · {res.latency_ms}ms{res.cache_hit ? ' · cache' : ''}
                </span>
              </div>
              <p className="text-base font-medium leading-relaxed">{res.primary.text}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="vani-btn vani-btn--confirm"
                  style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
                  onClick={applySuggestionInBox}
                >
                  Replace Draft
                </button>
                {undoDraft !== null && (
                  <button
                    type="button"
                    className="vani-btn vani-btn--secondary"
                    style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
                    onClick={undoReplacement}
                  >
                    Undo
                  </button>
                )}
                {waMobileLink && (
                  <a
                    href={waMobileLink}
                    target="_blank"
                    rel="noreferrer"
                    className="vani-btn vani-btn--primary"
                    style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
                  >
                    Open in WhatsApp ({phoneInput || 'Pick Chat'})
                  </a>
                )}
                {waWebLink && (
                  <a
                    href={waWebLink}
                    target="_blank"
                    rel="noreferrer"
                    className="vani-btn vani-btn--secondary"
                    style={{ minHeight: '34px', padding: '4px 12px', fontSize: '12px' }}
                  >
                    WhatsApp Web (Laptop)
                  </a>
                )}
              </div>
            </div>
          )}
          {notice && <p className="mt-2 text-xs font-semibold text-vani-sage">{notice}</p>}

          {/* Interactive QWERTY Keyboard Grid */}
          <div className="mt-3 space-y-1.5 border-t border-[var(--vani-border)] pt-3" aria-label="On-screen Vani QWERTY Keyboard">
            {QWERTY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex justify-center gap-1">
                {row.map((key) => {
                  const display =
                    shiftOn && /^[a-z]$/.test(key) ? key.toUpperCase() : key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => pressKey(key)}
                      className="flex-1 rounded border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold text-vani-ink active:bg-[var(--vani-accent-primary-soft)] sm:text-sm"
                    >
                      {display}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => pressKey(',')}
                className="w-12 rounded border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold"
              >
                ,
              </button>
              <button
                type="button"
                onClick={() => pressKey('Space')}
                className="flex-1 rounded border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold text-vani-inkSoft"
              >
                Space
              </button>
              <button
                type="button"
                onClick={() => pressKey('.')}
                className="w-12 rounded border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold"
              >
                .
              </button>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
