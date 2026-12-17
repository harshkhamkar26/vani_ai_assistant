import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Lock,
  Mic,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Volume2,
  Zap,
} from 'lucide-react';
import { isDefaultSensitiveHost } from '../../../../packages/editor-adapters/index';
import type {
  CommunicationContext,
  LocalSuggestResponse,
  SayItBetterOutcome,
  TransformResponse,
} from '../../../../packages/shared-types/index';
import { VaniClient } from '../../../../packages/sdk-client/index';
import type { ShowcaseScenarioLaunch } from './ProductShowcaseView';

const ANXIETY_SCENARIOS: ReadonlyArray<{
  pill: string;
  context: CommunicationContext;
  raw: string;
  incoming: string;
}> = [
  {
    pill: 'Will I sound rude to my manager?',
    context: 'manager',
    raw: 'send me the release numbers fast before 4 PM',
    incoming: 'Are we ready for the evening standup?',
  },
  {
    pill: 'Grammar anxiety in English emails',
    context: 'professor',
    raw: 'Sir kal assignment submit nahi kar paunga because viral fever tha',
    incoming: 'Please confirm if your team is submitting the capstone report tomorrow.',
  },
  {
    pill: 'Switching to ChatGPT breaks my WhatsApp flow',
    context: 'client',
    raw: 'kal report bhej do bahut jaldi chahiye',
    incoming: 'Can you share the updated campaign deck?',
  },
  {
    pill: 'Thinking in Hindi/Marathi, typing in English',
    context: 'colleague',
    raw: 'aaj office late aaunga because traffic bahut hai',
    incoming: 'Hey, are you joining the 10 AM sync?',
  },
  {
    pill: 'How do I decline a client deadline politely?',
    context: 'client',
    raw: 'friday ko nahi ho payega monday ko hi bhej paunga',
    incoming: 'Can we launch the build this Friday?',
  },
  {
    pill: 'Parents struggle with complex AI prompt boxes',
    context: 'parent',
    raw: 'mummy papa kal morning 10am hospital report leke aayenge tension mat lo',
    incoming: 'Beta report kab tak milegi?',
  },
];

const FUTURE_VISION_ITEMS = [
  {
    id: 'webgpu',
    title: 'On-Device WebGPU / NNAPI SLM',
    tag: 'Zero-Network AI',
    preview:
      'Runs quantized 1B–3B multilingual weights locally inside Chrome WebGPU and Android NPU—delivering full sentence rewrites in <75ms even in airplane mode.',
  },
  {
    id: 'memory',
    title: 'Contact Tone Memory Graph',
    tag: 'Zero-Tap Context',
    preview:
      'Automatically remembers you write Hinglish to Kabir, Formal EN-IN to Prof. Mehta, and Diplomatic EN to Client Rohan—zero manual switching needed.',
  },
  {
    id: 'whisper',
    title: 'Live Call & Meeting Whisper Overlay',
    tag: 'Audio-to-Prompt',
    preview:
      'Listens discreetly during Google Meet/Zoom interviews and surfaces 1-glance structured talking points when you hesitate mid-answer.',
  },
  {
    id: 'coach',
    title: 'Cross-Cultural Pragmatics Micro-Coach',
    tag: 'Learn As You Type',
    preview:
      'Shows a 1-line tip inside the Undo pill explaining why "jaldi bhej do" was softened to "at your earliest convenience", building fluency over time.',
  },
] as const;

export function speakQuick(text: string, lang = 'en-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.96;
  window.speechSynthesis.speak(u);
}

export function InteractiveProblemFixer({
  client,
  onLaunchDemo,
}: {
  client: VaniClient;
  onLaunchDemo: (s?: ShowcaseScenarioLaunch) => void;
}) {
  const [viewMode, setViewMode] = useState<'compare' | 'after'>('compare');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [outcome, setOutcome] = useState<SayItBetterOutcome>('more_polite');
  const [liveFix, setLiveFix] = useState<TransformResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeAnxiety = ANXIETY_SCENARIOS[selectedIdx];

  useEffect(() => {
    let active = true;
    setLoading(true);
    client
      .transform({
        text: activeAnxiety.raw,
        action: 'say_it_better',
        outcome,
        context: activeAnxiety.context,
        target_language: 'en-IN',
        variant_count: 3,
        client_platform: 'web_dashboard',
      }, { cancelPrevious: false })
      .then((res) => {
        if (active) setLiveFix(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [client, activeAnxiety, outcome]);

  return (
    <section
      id="sec-friction"
      className="rounded-[28px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)] sm:p-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-vani-terracotta">
            Interactive Problem &amp; Friction Lab
          </span>
          <h2 className="mt-1 font-editorial text-2xl font-normal sm:text-3xl">
            Wish you could express any thought, to anyone, without freezing?
          </h2>
          <p className="mt-1 text-sm text-vani-inkSoft">
            Toggle the comparison or click any communication fear below to watch Vani solve it live.
          </p>
        </div>

        <div className="flex rounded-full border border-[var(--vani-border-strong)] bg-vani-canvas p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('compare')}
            className={`rounded-full px-3.5 py-1.5 transition ${
              viewMode === 'compare' ? 'bg-[#1E1915] text-white dark:bg-[#F6F0E6] dark:text-[#171411]' : 'text-vani-inkSoft'
            }`}
          >
            Without Vani
          </button>
          <button
            type="button"
            onClick={() => setViewMode('after')}
            className={`rounded-full px-3.5 py-1.5 transition ${
              viewMode === 'after' ? 'bg-[#1F5B48] text-white' : 'text-vani-inkSoft'
            }`}
          >
            With Vani (Live Fix)
          </button>
        </div>
      </div>

      {/* Before vs After Split Cards */}
      <div className="mt-6 grid items-stretch gap-5 md:grid-cols-[1fr_auto_1fr]">
        <div
          className={`rounded-2xl border p-6 transition ${
            viewMode === 'compare'
              ? 'border-[#C4B5FD] bg-[#EDE9FE] text-[#2D1E5F] shadow-sm md:-rotate-1'
              : 'border-[#86EFAC] bg-[#DCFCE7] text-[#14532D]'
          }`}
        >
          <div className="text-xs font-bold uppercase tracking-wider opacity-75">
            {viewMode === 'compare' ? '1. The Brain Freeze' : '1. Vani Tier-1 (<2ms)'}
          </div>
          <p className="mt-2 text-sm leading-relaxed">
            {viewMode === 'compare'
              ? 'You know the exact thought in Hindi, Marathi, or Hinglish—but typing a formal English reply triggers hesitation and abrupt wording.'
              : 'Vani reads your raw Hinglish or shorthand right inside the keyboard, flags abruptness, and translates intent without losing dates or numbers.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'compare' ? 'after' : 'compare'))}
          title="Click to flip Before / After"
          className="mx-auto flex h-12 w-12 items-center justify-center self-center rounded-full bg-[var(--vani-accent-primary-soft)] font-editorial text-xl font-bold text-vani-terracotta shadow-sm transition hover:scale-110"
        >
          ⇄
        </button>

        <div
          className={`rounded-2xl border p-6 transition ${
            viewMode === 'compare'
              ? 'border-[#BAE6FD] bg-[#E0F2FE] text-[#0C3B5E] shadow-sm md:rotate-1'
              : 'border-[#86EFAC] bg-[#DCFCE7] text-[#14532D]'
          }`}
        >
          <div className="text-xs font-bold uppercase tracking-wider opacity-75">
            {viewMode === 'compare' ? '2. The Tab-Switching Tax' : '2. Zero App Switching'}
          </div>
          <p className="mt-2 text-sm leading-relaxed">
            {viewMode === 'compare'
              ? 'Leaving WhatsApp or Gmail to open a separate AI chatbot, explain who you are texting, and copy-paste back destroys conversational flow.'
              : '1 tap on Polite, Softer, or Diplomatic replaces the draft directly inside your active WhatsApp, Gmail, or Android keyboard with 1-tap Undo.'}
          </p>
        </div>
      </div>

      {/* Clickable Anxiety Marquee + Inline Live Fixer */}
      <div className="mt-7 overflow-hidden rounded-2xl bg-[#171411] p-5 text-[#F6F0E6]">
        <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-white/75">
          Click any worry below to test Vani’s live fix right here
        </p>
        <div className="vani-marquee-wrap">
          <div className="vani-marquee-track">
            {[...ANXIETY_SCENARIOS, ...ANXIETY_SCENARIOS].map((item, idx) => {
              const realIdx = idx % ANXIETY_SCENARIOS.length;
              const isSelected = realIdx === selectedIdx;
              return (
                <button
                  key={`${item.pill}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIdx(realIdx)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs transition ${
                    isSelected
                      ? 'border-[#EE7B5A] bg-[#B34222] text-white'
                      : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/15'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EE7B5A]" />
                  {item.pill}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Interactive Fix Drawer */}
        <div className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#F7B299]">
              Selected Worry: “{activeAnxiety.pill}” ({activeAnxiety.context})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['more_polite', 'Polite'],
                  ['softer', 'Softer'],
                  ['more_confident', 'Confident'],
                  ['shorter', 'Shorter'],
                ] as const
              ).map(([o, label]) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOutcome(o)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    outcome === o ? 'bg-[#EE7B5A] text-[#171411]' : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
              <div className="text-[10px] font-bold uppercase text-white/60">Raw Thought</div>
              <p className="mt-1 text-white/90">{activeAnxiety.raw}</p>
            </div>
            <div className="rounded-xl border border-[#5EC29F]/40 bg-[#1F5B48]/25 p-3 text-xs">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#7DE0BD]">
                <span>Vani Polished Output</span>
                {liveFix && <span>{liveFix.latency_ms}ms</span>}
              </div>
              <p className="mt-1 text-white">
                {loading ? 'Refining…' : liveFix?.primary.text || 'Tap a tone above to preview.'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 text-xs">
            {liveFix && (
              <>
                <button
                  type="button"
                  onClick={() => speakQuick(liveFix.primary.text)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Speak
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(liveFix.primary.text);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#5EC29F]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                onLaunchDemo({
                  context: activeAnxiety.context,
                  incoming: activeAnxiety.incoming,
                  draft: activeAnxiety.raw,
                  outcome,
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#B34222] px-4 py-1.5 font-semibold text-white hover:bg-[#98361A]"
            >
              Open in Phone Keyboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function InteractiveThreeStepSandbox({ client }: { client: VaniClient }) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState('Sir kal assignment submit nahi kar paunga because viral fever tha');
  const [context, setContext] = useState<CommunicationContext>('professor');
  const [localData, setLocalData] = useState<LocalSuggestResponse | null>(null);
  const [streamText, setStreamText] = useState('');
  const [transformRes, setTransformRes] = useState<TransformResponse | null>(null);
  const [streaming, setStreaming] = useState(false);

  const [chatBoxText, setChatBoxText] = useState('Sir kal assignment submit nahi kar paunga because viral fever tha');
  const [beforeInsertText, setBeforeInsertText] = useState<string | null>(null);

  useEffect(() => {
    if (draft.trim().length < 3) {
      setLocalData(null);
      return;
    }
    const t = window.setTimeout(() => {
      client.suggestLocal({ text: draft, context, target_language: 'en-IN' }).then(setLocalData).catch(() => {});
    }, 180);
    return () => window.clearTimeout(t);
  }, [client, draft, context]);

  async function runStreamStep2(outcome: SayItBetterOutcome = 'more_polite') {
    setActiveStep(2);
    setStreaming(true);
    setStreamText('');
    try {
      const res = await client.transformStream(
        {
          text: draft,
          action: 'say_it_better',
          outcome,
          context,
          target_language: 'en-IN',
          variant_count: 3,
          client_platform: 'web_dashboard',
        },
        {
          onMeta: setLocalData,
          onChunk: (txt) => setStreamText(txt),
        }
      );
      setTransformRes(res);
    } catch {
      // ignore
    } finally {
      setStreaming(false);
    }
  }

  function insertIntoChat(textToInsert: string) {
    setBeforeInsertText(chatBoxText);
    setChatBoxText(textToInsert);
    setActiveStep(3);
  }

  return (
    <section
      id="sec-steps"
      className="rounded-[28px] bg-[#171411] p-6 text-[#F6F0E6] shadow-[var(--vani-shadow-card)] sm:p-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#EE7B5A]">
            Interactive 3-Step Pipeline Sandbox
          </span>
          <h2 className="mt-1 font-editorial text-2xl font-normal text-white sm:text-3xl">
            Experience all three steps live right here
          </h2>
        </div>
        <div className="flex gap-2">
          {([1, 2, 3] as const).map((stepNum) => (
            <button
              key={stepNum}
              type="button"
              onClick={() => setActiveStep(stepNum)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeStep === stepNum
                  ? 'bg-[#B34222] text-white'
                  : 'border border-white/20 bg-white/5 text-white/75 hover:bg-white/10'
              }`}
            >
              Step {stepNum}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
        {/* Left: Step selectors */}
        <div className="space-y-3">
          {[
            {
              num: 1 as const,
              icon: Mic,
              title: '1. Type or Speak Naturally',
              desc: 'Edit the thought on the right. Tier-1 NLP detects script, clarity score, and recipient risk in <2ms.',
            },
            {
              num: 2 as const,
              icon: Zap,
              title: '2. Stream Tone & Context Variants',
              desc: 'Click any tone chip or Stream button to run SSE /v1/transform/stream with Semantic Guardrails.',
            },
            {
              num: 3 as const,
              icon: CheckCircle2,
              title: '3. Insert Discreetly + 1-Tap Undo',
              desc: 'Click any streamed suggestion to inject it atomically into the simulated WhatsApp bar with instant Undo.',
            },
          ].map((s) => {
            const Icon = s.icon;
            const selected = activeStep === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setActiveStep(s.num)}
                className={`block w-full rounded-2xl border p-4 text-left transition ${
                  selected
                    ? 'border-[#EE7B5A] bg-white/10'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                  <Icon className="h-4 w-4 text-[#EE7B5A]" />
                  {s.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/75">{s.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Live Interactive Stage */}
        <div className="rounded-3xl border border-white/15 bg-black/55 p-5">
          {activeStep === 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[#5EC29F]">
                  <span className="h-2 w-2 rounded-full bg-[#5EC29F]" />
                  {localData ? `Tier-1: ${localData.detected_language} (${localData.latency_ms}ms)` : 'Analyzing…'}
                </span>
                <select
                  aria-label="Step 1 context"
                  value={context}
                  onChange={(e) => setContext(e.target.value as CommunicationContext)}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white"
                >
                  <option value="professor" className="text-black">To: Professor</option>
                  <option value="client" className="text-black">To: Client</option>
                  <option value="manager" className="text-black">To: Manager</option>
                  <option value="friend" className="text-black">To: Friend</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setChatBoxText(e.target.value);
                }}
                aria-label="Step 1 live thought input"
                className="w-full rounded-2xl border border-white/15 bg-white/5 p-3 text-sm text-white"
              />

              {localData && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs">
                  <span>
                    Clarity: <strong className="text-[#7DE0BD]">{localData.clarity_score ?? 84}/100</strong>
                  </span>
                  <span className="text-white/75">{localData.tone_signals?.join(' · ')}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => runStreamStep2('more_polite')}
                className="w-full rounded-full bg-[#B34222] py-2.5 text-xs font-semibold text-white hover:bg-[#98361A]"
              >
                Stream Step 2 Suggestions →
              </button>
            </div>
          )}

          {activeStep === 2 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[#F7B299]">
                  <Sparkles className="h-3.5 w-3.5" /> SSE Stream + Guardrail
                </span>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['more_polite', 'Polite'],
                      ['softer', 'Softer'],
                      ['shorter', 'Shorter'],
                    ] as const
                  ).map(([o, lbl]) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => runStreamStep2(o)}
                      className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] hover:bg-[#B34222]"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {streaming ? (
                <div className="rounded-xl border border-[#EE7B5A]/50 bg-[#B34222]/20 p-3 text-xs text-white">
                  {streamText || 'Streaming from Vani router…'}
                </div>
              ) : transformRes ? (
                <div className="space-y-2">
                  {[transformRes.primary, ...transformRes.alternatives].slice(0, 3).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => insertIntoChat(opt.text)}
                      className="block w-full rounded-xl border border-white/15 bg-white/5 p-3 text-left text-xs transition hover:border-[#5EC29F] hover:bg-[#1F5B48]/30"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#F7B299]">
                        <span>{opt.label}</span>
                        <span className="text-[#7DE0BD]">Tap to Insert →</span>
                      </div>
                      <p className="mt-1 text-white">{opt.text}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => runStreamStep2('more_polite')}
                  className="w-full rounded-full bg-[#B34222] py-2.5 text-xs font-semibold text-white"
                >
                  Generate Live Options Now
                </button>
              )}
            </div>
          )}

          {activeStep === 3 && (
            <div className="space-y-3">
              <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-black px-4 py-1 text-xs font-semibold text-white">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#5EC29F]" />
                Discreet Overlay · In-Place WhatsApp Bar
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#111B21] p-3 text-left text-xs text-white">
                <div className="mb-1 text-[10px] font-bold uppercase text-[#5EC29F]">Active Chat Box</div>
                <p className="leading-relaxed">{chatBoxText}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {beforeInsertText !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatBoxText(beforeInsertText);
                      setBeforeInsertText(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> 1-Tap Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => runStreamStep2('more_polite')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#1F5B48] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#174637]"
                >
                  Try Another Tone
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function InteractivePrivacyAndRoadmap() {
  const [testHost, setTestHost] = useState('hdfcbank.com');
  const [isPasswordField, setIsPasswordField] = useState(false);
  const [selectedVision, setSelectedVision] = useState<string>('webgpu');
  const [votes, setVotes] = useState<Record<string, number>>({
    webgpu: 42,
    memory: 38,
    whisper: 51,
    coach: 29,
  });

  const cleanHost = testHost
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .toLowerCase();
  const hostBlocked = cleanHost ? isDefaultSensitiveHost(cleanHost) : false;
  const blocked = hostBlocked || isPasswordField;
  const activeVision = FUTURE_VISION_ITEMS.find((v) => v.id === selectedVision) ?? FUTURE_VISION_ITEMS[0];

  return (
    <section id="sec-privacy" className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      {/* Interactive Privacy & Banking Guard Simulator */}
      <div className="rounded-[24px] border border-[var(--vani-border)] bg-[var(--vani-accent-confirm-soft)] p-6 text-[var(--vani-accent-confirm-soft-fg)]">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
          <Lock className="h-4 w-4" /> Live Privacy &amp; Banking Guard Tester
        </div>
        <h3 className="mt-2 font-editorial text-2xl font-normal">Test any website or field live</h3>
        <p className="mt-1 text-xs opacity-90">
          Powered by Vani’s production <code>isDefaultSensitiveHost()</code> policy used in the Chrome Extension &amp; Android IME.
        </p>

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {['hdfcbank.com', 'web.whatsapp.com', 'mail.google.com', 'paypal.com'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setTestHost(sample)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  cleanHost === sample
                    ? 'border-[#184B3B] bg-[#184B3B] text-white'
                    : 'border-black/15 bg-white/70 text-[#184B3B] hover:bg-white'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={testHost}
            onChange={(e) => setTestHost(e.target.value)}
            placeholder="Enter domain (e.g. sbi.co.in or linkedin.com)"
            aria-label="Test website privacy guard"
            className="w-full rounded-xl border border-black/20 bg-white px-3 py-2 text-sm text-[#1E1915]"
          />

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={isPasswordField}
              onChange={(e) => setIsPasswordField(e.target.checked)}
              className="h-4 w-4 accent-[#B34222]"
            />
            Simulate password / OTP / CVV input field
          </label>

          <div
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs font-semibold ${
              blocked
                ? 'border-[#B34222]/40 bg-[#FAEAE5] text-[#98361A]'
                : 'border-[#1F5B48]/40 bg-white text-[#184B3B]'
            }`}
          >
            {blocked ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              {blocked
                ? `BLOCKED AUTOMATICALLY: ${isPasswordField ? 'Sensitive password/OTP input detected' : `${cleanHost} is a protected banking/auth domain`}. Vani refuses to read or capture keystrokes.`
                : `ALLOWED ON DEMAND: ${cleanHost || 'this site'} is safe. Vani activates only when you click or press Alt+Shift+Space.`}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Shipped vs Future Scope Explorer */}
      <div className="space-y-4 rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#C4B5FD] bg-[#F5F3FF] p-4 text-[#2D1E5F]">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4 text-[#5B21B6]" /> Shipped &amp; Live Now
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-snug">
              <li>✓ &lt;2ms Local NLP + Tone Friction Radar</li>
              <li>✓ 19 Contexts &amp; 10 Emotional Tones</li>
              <li>✓ SSE Streaming + Semantic Guardrail</li>
              <li>✓ Android IME, Chrome MV3 &amp; Web PWA</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-[#0C3B5E]">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Cpu className="h-4 w-4 text-[#0369A1]" /> Future Scope (Click to Explore)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FUTURE_VISION_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedVision(item.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedVision === item.id
                      ? 'bg-[#0369A1] text-white'
                      : 'bg-white text-[#0C3B5E] hover:bg-[#E0F2FE]'
                  }`}
                >
                  {item.title.split(' ')[0]} {item.title.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Expanded Interactive Future Vision Preview */}
        <div className="rounded-2xl border border-[var(--vani-border)] bg-vani-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-vani-terracotta">
                {activeVision.tag}
              </span>
              <h4 className="mt-1 text-sm font-bold text-vani-ink">{activeVision.title}</h4>
            </div>
            <button
              type="button"
              onClick={() => setVotes((v) => ({ ...v, [activeVision.id]: (v[activeVision.id] ?? 0) + 1 }))}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-3 py-1 text-xs font-semibold text-vani-ink hover:border-[#B34222]"
            >
              <ThumbsUp className="h-3.5 w-3.5 text-vani-terracotta" />
              Upvote ({votes[activeVision.id] ?? 0})
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-vani-inkSoft">{activeVision.preview}</p>
        </div>
      </div>
    </section>
  );
}
