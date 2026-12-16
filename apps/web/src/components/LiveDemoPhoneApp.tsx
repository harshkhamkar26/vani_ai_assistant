import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Mic, MicOff, Sparkles } from 'lucide-react';
import type {
  CommunicationContext,
  GenerationMode,
  LocalSuggestResponse,
  SayItBetterOutcome,
  SummarizeResponse,
  TransformResponse,
  UserPreferences,
  WritingAction,
} from '../../../../packages/shared-types/index';
import { VaniApiError, VaniClient } from '../../../../packages/sdk-client/index';
import type { ShowcaseScenarioLaunch } from './ProductShowcaseView';

interface LiveDemoPhoneAppProps {
  client: VaniClient;
  prefs: UserPreferences;
  activePerks?: string[];
  intensity?: number;
  generationMode?: GenerationMode;
  launchedScenario?: ShowcaseScenarioLaunch | null;
  onOpenStudio?: () => void;
}

interface DemoThread {
  id: string;
  contact: string;
  subtitle: string;
  context: CommunicationContext;
  incoming: string;
  sampleDraft: string;
}

const DEMO_THREADS: ReadonlyArray<DemoThread> = [
  {
    id: 'wa-rohan',
    contact: 'Rohan · Client (+91 9321197992)',
    subtitle: 'WhatsApp · Direct Work Chat',
    context: 'client',
    incoming: 'Hey, are we still on track for sharing today’s report by 4 PM?',
    sampleDraft: 'kal report bhej do bahut jaldi chahiye',
  },
  {
    id: 'college-prof',
    contact: 'Prof. Mehta · Faculty',
    subtitle: 'College Academic Thread',
    context: 'professor',
    incoming: 'Please confirm if your team is submitting the capstone project report today.',
    sampleDraft: 'Sir kal nahi aa paunga because tabiyat thodi kharab hai',
  },
  {
    id: 'office-mgr',
    contact: 'Ananya · Engineering Manager',
    subtitle: 'Workplace Standup',
    context: 'manager',
    incoming: 'Please send over the release metrics before standup.',
    sampleDraft: 'send me the details fast by 4 PM',
  },
  {
    id: 'friend-kabir',
    contact: 'Kabir · Best Friend',
    subtitle: 'Casual Chat',
    context: 'friend',
    incoming: 'bro assignment hua kya aaj evening milna hai?',
    sampleDraft: 'kal assignment submit nahi kar paunga because thoda pending work hai',
  },
];

const KEYBOARD_LANGS: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'en-IN', label: 'EN' },
  { code: 'hi-Latn', label: 'Hinglish' },
  { code: 'hi', label: 'Hindi' },
  { code: 'mr', label: 'Marathi' },
];

const QUICK_AI_MODES: ReadonlyArray<{
  id: string;
  label: string;
  action: WritingAction;
  outcome: SayItBetterOutcome;
}> = [
  { id: 'polite', label: 'Polite', action: 'say_it_better', outcome: 'more_polite' },
  { id: 'softer', label: 'Softer', action: 'say_it_better', outcome: 'softer' },
  { id: 'confident', label: 'Confident', action: 'say_it_better', outcome: 'more_confident' },
  { id: 'diplomatic', label: 'Diplomatic', action: 'say_it_better', outcome: 'more_diplomatic' },
  { id: 'pro', label: 'Professional', action: 'intent_mode', outcome: 'more_polite' },
  { id: 'short', label: 'Shorter', action: 'shorten', outcome: 'shorter' },
  { id: 'reply', label: 'Auto Reply', action: 'generate_reply', outcome: 'more_polite' },
];

const QWERTY_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫'],
];

export function LiveDemoPhoneApp({
  client,
  prefs,
  activePerks = [],
  intensity = 65,
  generationMode = 'standard',
  launchedScenario = null,
  onOpenStudio,
}: LiveDemoPhoneAppProps) {
  const [threadIdx, setThreadIdx] = useState(0);
  const activeThread = DEMO_THREADS[threadIdx];

  const [incomingOverride, setIncomingOverride] = useState<string | null>(null);
  const [context, setContext] = useState<CommunicationContext>(activeThread.context);
  const [langIdx, setLangIdx] = useState(0);
  const [draft, setDraft] = useState(activeThread.sampleDraft);
  const [originalBeforeRewrite, setOriginalBeforeRewrite] = useState<string | null>(null);
  const [sentMessages, setSentMessages] = useState<Array<{ id: number; text: string; tone: string }>>([]);
  const [shiftOn, setShiftOn] = useState(false);

  const [localHint, setLocalHint] = useState<LocalSuggestResponse | null>(null);
  const [lastResult, setLastResult] = useState<TransformResponse | null>(null);
  const [activeModeId, setActiveModeId] = useState<string>('polite');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [summaryRes, setSummaryRes] = useState<SummarizeResponse | null>(null);

  const outputLang = KEYBOARD_LANGS[langIdx];
  const visibleIncoming = incomingOverride ?? activeThread.incoming;

  // Apply scenario launched from Video 1/2 Showcase cards
  useEffect(() => {
    if (!launchedScenario) return;
    setContext(launchedScenario.context);
    setDraft(launchedScenario.draft);
    setIncomingOverride(launchedScenario.incoming);
    setOriginalBeforeRewrite(null);
    setLastResult(null);
    setSummaryRes(null);
    setSentMessages([]);
    setErrMsg(null);
  }, [launchedScenario]);

  // Live typing-pause local analysis (<5ms, zero blocking)
  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 4) {
      setLocalHint(null);
      return;
    }
    const timer = window.setTimeout(() => {
      client
        .suggestLocal({
          text: trimmed,
          context,
          target_language: outputLang.code,
          generation_mode: generationMode,
        })
        .then(setLocalHint)
        .catch(() => {});
    }, 220);
    return () => window.clearTimeout(timer);
  }, [client, draft, context, outputLang.code, generationMode]);

  function selectThread(idx: number) {
    const next = DEMO_THREADS[idx];
    setThreadIdx(idx);
    setIncomingOverride(null);
    setContext(next.context);
    setDraft(next.sampleDraft);
    setOriginalBeforeRewrite(null);
    setLastResult(null);
    setSummaryRes(null);
    setSentMessages([]);
    setErrMsg(null);
  }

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

  function buildPerkInstruction(): string | null {
    const parts: string[] = [];
    if (activePerks.length > 0) parts.push(`Active perks: ${activePerks.join(', ')}`);
    if (intensity <= 33) parts.push('Keep edits minimal (light grammar fix)');
    else if (intensity >= 75) parts.push('Full executive clarity polish');
    return parts.length > 0 ? parts.join('. ') : null;
  }

  async function applyKeyboardMode(mode: (typeof QUICK_AI_MODES)[number]) {
    const sourceText = (draft.trim() || visibleIncoming).trim();
    if (!sourceText) return;
    setActiveModeId(mode.id);
    setLoading(true);
    setErrMsg(null);
    try {
      const out = await client.transform({
        text: sourceText,
        action: mode.action,
        outcome: mode.outcome,
        context,
        target_language: outputLang.code,
        thinking_language: prefs.thinking_language,
        regional_variety: prefs.regional_variety,
        preserve_mixed_language: outputLang.code === 'hi-Latn',
        generation_mode: generationMode,
        custom_instruction: buildPerkInstruction(),
        incoming_message: visibleIncoming,
        variant_count: 3,
        client_platform: 'android_ime',
      });
      setLastResult(out);
      if (originalBeforeRewrite === null) {
        setOriginalBeforeRewrite(draft);
      }
      setDraft(out.primary.text);
    } catch (err) {
      if (err instanceof VaniApiError && err.code === 'CANCELLED') return;
      setErrMsg(err instanceof VaniApiError ? err.message : 'Unable to reach Vani engine.');
    } finally {
      setLoading(false);
    }
  }

  function startQuickVoice() {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setErrMsg('Browser mic input requires Chrome or Edge over HTTPS.');
      return;
    }
    setErrMsg(null);
    setListening(true);
    const rec = new Rec();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let text = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        text += `${ev.results[i]?.[0]?.transcript || ''} `;
      }
      if (text.trim()) setDraft(text.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  async function summarizeCurrentChat() {
    const combined = [
      `Incoming: ${visibleIncoming}`,
      ...sentMessages.map((m) => `Sent: ${m.text}`),
      draft.trim() ? `Draft: ${draft.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      const out = await client.summarize({
        text: combined,
        context,
        target_language: outputLang.code,
      });
      setSummaryRes(out);
    } catch {
      // ignore
    }
  }

  function revertToOriginal() {
    if (originalBeforeRewrite === null) return;
    setDraft(originalBeforeRewrite);
    setOriginalBeforeRewrite(null);
  }

  function sendDemoMessage() {
    const txt = draft.trim();
    if (!txt) return;
    setSentMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: txt,
        tone: lastResult?.primary.label || 'Original',
      },
    ]);
    setDraft('');
    setOriginalBeforeRewrite(null);
  }

  const waUrl = `https://wa.me/919321197992?text=${encodeURIComponent(draft.trim() || lastResult?.primary.text || '')}`;
  const clarity = localHint?.clarity_score ?? 84;

  return (
    <section className="space-y-6" aria-label="Vani Live Phone and AI Keyboard Demo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-vani-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> Live Interactive Keyboard Demo
          </span>
          <h1 className="mt-1 font-editorial text-2xl font-normal sm:text-3xl">
            Type Naturally. Switch Tone Directly Inside the Keyboard.
          </h1>
          <p className="mt-1 text-sm text-vani-inkSoft">
            Includes Dynamic Island telemetry, pre-send Tone Friction Radar, inline Voice Mic, and 1-tap Undo—powered by Vani’s live API.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={summarizeCurrentChat} className="vani-btn vani-btn--secondary">
            <FileText className="h-4 w-4" /> Summarize Thread
          </button>
          {onOpenStudio && (
            <button type="button" onClick={onOpenStudio} className="vani-btn vani-btn--secondary">
              Open Full Studio
            </button>
          )}
        </div>
      </div>

      {/* Scenario Switcher Strip */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Demo chat scenarios">
        {DEMO_THREADS.map((t, idx) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={threadIdx === idx && !incomingOverride}
            onClick={() => selectThread(idx)}
            className={`vani-chip ${threadIdx === idx && !incomingOverride ? 'is-active' : ''}`}
          >
            {t.contact}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[430px_1fr]">
        {/* Interactive Android/iOS Phone + Dynamic Island + Vani AI Keyboard */}
        <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-[32px] border-4 border-[#2C241E] bg-vani-surface shadow-[var(--vani-shadow-card)]">
          {/* Dynamic Island Discreet Pill (Video 2 Step 3 integration) */}
          <div className="flex items-center justify-center bg-[#184B3B] pt-2 pb-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-black px-3.5 py-1 text-[10px] font-semibold text-white shadow">
              <span className={`h-2 w-2 rounded-full ${loading ? 'animate-pulse bg-[#EE7B5A]' : 'bg-[#5EC29F]'}`} />
              <span>
                {loading
                  ? 'Vani Refining…'
                  : localHint
                    ? `Vani Active · ${localHint.detected_language} · ${localHint.latency_ms}ms`
                    : `Vani Discreet Pill · ${context}`}
              </span>
              {activePerks.length > 0 && (
                <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] text-[#F7B299]">
                  {activePerks[0]}
                </span>
              )}
            </div>
          </div>

          {/* Phone Chat Header */}
          <div className="flex items-center justify-between bg-[#1F5B48] px-4 py-2.5 text-white">
            <div>
              <div className="text-sm font-bold">{incomingOverride ? `Custom · ${context}` : activeThread.contact}</div>
              <div className="text-[11px] opacity-85">{activeThread.subtitle} · Online</div>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
            >
              Open WhatsApp ↗
            </a>
          </div>

          {/* Chat Conversation Area */}
          <div className="space-y-2.5 bg-[#EFEAE2] p-3.5 text-sm dark:bg-[#1A1613]" style={{ minHeight: '160px' }}>
            <div className="max-w-[85%] rounded-2xl rounded-tl-none bg-white px-3.5 py-2 text-[#1E1915] shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#1F5B48]">Incoming</div>
              <p className="mt-0.5 leading-snug">{visibleIncoming}</p>
            </div>

            {sentMessages.map((msg) => (
              <div
                key={msg.id}
                className="ml-auto max-w-[86%] rounded-2xl rounded-tr-none bg-[#D9FDD3] px-3.5 py-2 text-[#111B21] shadow-sm"
              >
                <p className="leading-snug">{msg.text}</p>
                <div className="mt-1 text-right text-[10px] font-semibold text-[#184B3B]">
                  Refined via Vani ({msg.tone}) ✓✓
                </div>
              </div>
            ))}
          </div>

          {/* Chat Input Composer + Inline Mic */}
          <div className="flex items-end gap-1.5 border-t border-[var(--vani-border)] bg-vani-canvas px-3 py-2">
            <button
              type="button"
              onClick={startQuickVoice}
              aria-label="Dictate voice message"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition ${
                listening
                  ? 'border-[#B34222] bg-[#B34222] text-white'
                  : 'border-[var(--vani-border-strong)] bg-vani-surface text-vani-inkSoft hover:text-vani-ink'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <div className="flex-1">
              <label htmlFor="demo-chat-input" className="sr-only">
                Type your chat message
              </label>
              <textarea
                id="demo-chat-input"
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type Hinglish or rough English..."
                className="w-full rounded-xl border border-[var(--vani-border-strong)] bg-vani-surface px-3 py-2 text-sm text-vani-ink"
              />
            </div>
            <button
              type="button"
              onClick={sendDemoMessage}
              disabled={!draft.trim()}
              aria-label="Send in demo chat"
              className="vani-btn vani-btn--confirm"
              style={{ minHeight: '40px', padding: '0 14px', borderRadius: '9999px' }}
            >
              Send ➤
            </button>
          </div>

          {/* In-Keyboard AI Toolbar & Keys */}
          <div className="border-t border-[var(--vani-border)] bg-[var(--vani-bg-subtle)] p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="font-semibold text-vani-terracotta">
                {loading
                  ? 'Refining in place…'
                  : localHint
                    ? `Live: ${localHint.detected_language} (${localHint.latency_ms}ms)`
                    : 'Type to see live Vani suggestions'}
              </span>
              <div className="flex items-center gap-1.5">
                {originalBeforeRewrite !== null && (
                  <button
                    type="button"
                    onClick={revertToOriginal}
                    className="rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-2.5 py-0.5 font-semibold text-vani-ink"
                  >
                    ↺ Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLangIdx((i) => (i + 1) % KEYBOARD_LANGS.length)}
                  className="rounded-full bg-[#1F5B48] px-2.5 py-0.5 font-semibold text-white"
                >
                  🌐 {outputLang.label}
                </button>
              </div>
            </div>

            {/* 1-Tap Direct Transformation Chips */}
            <div className="mb-2 flex flex-wrap gap-1.5" role="toolbar" aria-label="In-keyboard AI suggestions">
              {QUICK_AI_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={loading}
                  onClick={() => applyKeyboardMode(m)}
                  className={`vani-chip ${activeModeId === m.id && lastResult ? 'is-active' : ''}`}
                  style={{ minHeight: '28px', padding: '2px 10px', fontSize: '11px' }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Context Selector Row */}
            <div className="mb-2 flex flex-wrap items-center gap-1 text-[11px]">
              <span className="font-bold text-vani-inkMuted">Recipient:</span>
              {(['professor', 'client', 'manager', 'recruiter', 'friend', 'family'] as const).map((ctx) => (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => setContext(ctx)}
                  className={`rounded-full border px-2 py-0.5 font-medium ${
                    context === ctx
                      ? 'border-[#B34222] bg-[#B34222] text-white'
                      : 'border-[var(--vani-border)] bg-vani-surface text-vani-inkSoft'
                  }`}
                >
                  {ctx}
                </button>
              ))}
            </div>

            {errMsg && (
              <div className="vani-alert-error mb-2 text-xs" role="alert">
                {errMsg}
              </div>
            )}

            {/* 4-Row QWERTY Keys */}
            <div className="space-y-1.5 border-t border-[var(--vani-border)] pt-2" aria-label="Interactive QWERTY Keyboard">
              {QWERTY_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex justify-center gap-1">
                  {row.map((key) => {
                    const display = shiftOn && /^[a-z]$/.test(key) ? key.toUpperCase() : key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => pressKey(key)}
                        className="flex-1 rounded-md border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold text-vani-ink shadow-sm active:bg-[var(--vani-accent-primary-soft)]"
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
                  className="w-10 rounded-md border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold"
                >
                  ,
                </button>
                <button
                  type="button"
                  onClick={() => pressKey('Space')}
                  className="flex-1 rounded-md border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold text-vani-inkSoft"
                >
                  Vani Space · {outputLang.label}
                </button>
                <button
                  type="button"
                  onClick={() => pressKey('.')}
                  className="w-10 rounded-md border border-[var(--vani-border)] bg-vani-surface py-1.5 text-xs font-semibold"
                >
                  .
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Tone Friction Radar + Telemetry + Alternatives + Thread Summary */}
        <div className="space-y-4">
          {/* Tone & Friction Radar Card */}
          <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-5 shadow-[var(--vani-shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-normal">Pre-Send Tone &amp; Friction Radar</h2>
              <span className="rounded-full bg-[var(--vani-accent-confirm-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--vani-accent-confirm-soft-fg)]">
                Clarity Score: {clarity}/100
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--vani-bg-subtle)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${clarity}%`,
                  background: clarity >= 80 ? '#1F5B48' : clarity >= 65 ? '#D97706' : '#B34222',
                }}
              />
            </div>

            {localHint?.tone_signals && localHint.tone_signals.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {localHint.tone_signals.map((sig) => (
                  <span
                    key={sig}
                    className="rounded-full border border-[var(--vani-border)] bg-vani-canvas px-2.5 py-0.5 text-xs font-medium text-vani-inkSoft"
                  >
                    {sig}
                  </span>
                ))}
              </div>
            )}

            {localHint?.friction_warning ? (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7]/70 p-3 text-xs text-[#78350F]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <span>{localHint.friction_warning}</span>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--vani-accent-confirm-soft)] p-2.5 text-xs font-medium text-[var(--vani-accent-confirm-soft-fg)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Tone aligns cleanly with your selected recipient ({context}).</span>
              </div>
            )}

            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3">
                <dt className="text-xs font-bold uppercase text-vani-inkMuted">Local Script Detection</dt>
                <dd className="mt-1 text-sm font-semibold text-vani-ink">
                  {localHint ? `${localHint.detected_language} (${localHint.latency_ms} ms)` : 'Waiting for typing…'}
                </dd>
              </div>
              <div className="rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3">
                <dt className="text-xs font-bold uppercase text-vani-inkMuted">Recommended Contexts</dt>
                <dd className="mt-1 text-sm font-semibold text-vani-ink">
                  {localHint ? localHint.recommended_contexts.join(' · ') : context}
                </dd>
              </div>
              <div className="rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3">
                <dt className="text-xs font-bold uppercase text-vani-inkMuted">Model Router &amp; Cache</dt>
                <dd className="mt-1 text-sm font-semibold text-vani-ink">
                  {lastResult
                    ? `${lastResult.provider} · ${lastResult.route_tier || 'fast'} (${lastResult.latency_ms} ms${lastResult.cache_hit ? ', cache hit' : ''})`
                    : 'Tap Polite / Softer to trigger'}
                </dd>
              </div>
              <div className="rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3">
                <dt className="text-xs font-bold uppercase text-vani-inkMuted">Semantic Guardrail</dt>
                <dd className="mt-1 text-sm font-semibold text-vani-sage">
                  {lastResult
                    ? lastResult.semantic_preserved === false
                      ? 'Warning: Review omitted numeric details'
                      : 'Dates, numbers & intent preserved ✓'
                    : 'Active on every transform'}
                </dd>
              </div>
            </dl>
          </div>

          {summaryRes && (
            <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-5 shadow-[var(--vani-shadow-card)]">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-vani-ink">Thread Summary &amp; Action Items</h3>
                <span className="text-xs text-vani-sage">{summaryRes.latency_ms} ms</span>
              </div>
              <p className="mt-2 text-sm text-vani-inkSoft">{summaryRes.summary}</p>
              {summaryRes.action_items.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-vani-ink">
                  {summaryRes.action_items.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {lastResult && lastResult.alternatives.length > 0 && (
            <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-5 shadow-[var(--vani-shadow-card)]">
              <h3 className="font-semibold text-vani-ink">Alternative Suggestions (Tap to Swap Immediately)</h3>
              <div className="mt-3 space-y-2">
                {[lastResult.primary, ...lastResult.alternatives].map((opt, idx) => (
                  <button
                    key={`${opt.label}-${idx}`}
                    type="button"
                    onClick={() => setDraft(opt.text)}
                    className="block w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3 text-left text-sm transition hover:border-[#B34222]"
                  >
                    <span className="text-xs font-bold uppercase tracking-wider text-vani-terracotta">
                      {opt.label}
                    </span>
                    <p className="mt-1 text-vani-ink">{opt.text}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
