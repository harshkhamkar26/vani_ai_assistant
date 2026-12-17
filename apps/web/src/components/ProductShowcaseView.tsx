import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  CommunicationContext,
  GenerationMode,
  LocalSuggestResponse,
  SayItBetterOutcome,
  SummarizeResponse,
  TransformResponse,
} from '../../../../packages/shared-types/index';
import { VaniClient } from '../../../../packages/sdk-client/index';
import { VaniCompanionOrb } from './VaniCompanionOrb';
import {
  InteractivePrivacyAndRoadmap,
  InteractiveProblemFixer,
  InteractiveThreeStepSandbox,
  speakQuick,
} from './ShowcaseInteractiveSections';

export interface ShowcaseScenarioLaunch {
  context: CommunicationContext;
  draft: string;
  incoming: string;
  outcome: SayItBetterOutcome;
  generationMode?: GenerationMode;
}

interface ProductShowcaseViewProps {
  client: VaniClient;
  engineInfo: string;
  activePerks: string[];
  intensity: number;
  generationMode: GenerationMode;
  onTogglePerk: (perk: string) => void;
  onChangeIntensity: (value: number) => void;
  onChangeGenerationMode: (mode: GenerationMode) => void;
  onLaunchDemo: (scenario?: ShowcaseScenarioLaunch) => void;
  onOpenOnboarding: () => void;
  onOpenStudio: () => void;
}

const ORBIT_SUGGESTIONS: ReadonlyArray<{
  id: string;
  title: string;
  tag: string;
  text: string;
  posClass: string;
  scenario: ShowcaseScenarioLaunch;
}> = [
  {
    id: 'prof',
    title: 'Academic · Professor',
    tag: 'Polite · <2ms',
    text: '“Sir kal assignment submit nahi kar paunga…” → Polite extension email',
    posClass: 'lg:-left-10 lg:top-6',
    scenario: {
      context: 'professor',
      incoming: 'Please confirm if your team is submitting the capstone report today.',
      draft: 'Sir kal assignment submit nahi kar paunga because viral fever tha',
      outcome: 'more_polite',
    },
  },
  {
    id: 'client',
    title: 'Work · Client Update',
    tag: 'Diplomatic · EN-IN',
    text: '“kal report bhej do bahut jaldi chahiye” → Diplomatic client request',
    posClass: 'lg:-right-10 lg:top-10',
    scenario: {
      context: 'client',
      incoming: 'Hey, are we still on track for sharing today’s report by 4 PM?',
      draft: 'kal report bhej do bahut jaldi chahiye',
      outcome: 'more_diplomatic',
    },
  },
  {
    id: 'friend',
    title: 'Best Friend · Hinglish',
    tag: 'Preserved Mix',
    text: 'Keeps natural Hinglish warmth intact while cleaning flow for WhatsApp.',
    posClass: 'lg:-left-8 lg:bottom-8',
    scenario: {
      context: 'best_friend',
      incoming: 'bro assignment hua kya aaj evening milna hai?',
      draft: 'kal assignment submit nahi kar paunga yaar thoda pending kaam hai',
      outcome: 'softer',
    },
  },
  {
    id: 'elder',
    title: 'Accessibility · Elder Mode',
    tag: 'Clear & Large UI',
    text: 'Transforms dense notes into crystal-clear everyday phrasing for parents.',
    posClass: 'lg:-right-8 lg:bottom-6',
    scenario: {
      context: 'family',
      incoming: 'Beta, bank KYC aur medical report ka status kya hua?',
      draft: 'mummy papa kal morning 10am hospital report leke aayenge tension mat lo',
      outcome: 'warmer',
      generationMode: 'elder_friendly',
    },
  },
];

const SITUATION_CARDS: ReadonlyArray<{
  id: string;
  filter: string;
  title: string;
  desc: string;
  pill: string;
  bg: string;
  ink: string;
  scenario: ShowcaseScenarioLaunch;
}> = [
  {
    id: 'academics',
    filter: 'For Academics',
    title: 'Vani for College & Professors',
    desc: 'Turn rushed Hinglish notes about extensions or project doubts into respectful academic emails without losing dates.',
    pill: 'Respectful & Clear',
    bg: 'linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 100%)',
    ink: '#2E1E5B',
    scenario: {
      context: 'professor',
      incoming: 'Please confirm your capstone submission status.',
      draft: 'Sir kal report submit nahi kar paunga viral fever hai two more days chahiye',
      outcome: 'more_polite',
    },
  },
  {
    id: 'sales',
    filter: 'For Work & Clients',
    title: 'Vani for Clients & Standups',
    desc: 'Soften urgent imperatives like “jaldi bhej do” into confident, diplomatic client follow-ups inside WhatsApp or Gmail.',
    pill: 'Reach Your Goals',
    bg: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
    ink: '#0F3D5E',
    scenario: {
      context: 'client',
      incoming: 'Can we push the release to Friday evening?',
      draft: 'friday tight hoga monday safe launch rahega partial preview de dunga',
      outcome: 'more_diplomatic',
    },
  },
  {
    id: 'career',
    filter: 'For Interviews',
    title: 'Vani for Recruiters & Career',
    desc: 'Craft crisp LinkedIn replies, portfolio follow-ups, and interview scheduling notes that sound naturally confident.',
    pill: 'Be Confident',
    bg: 'linear-gradient(135deg, #FAEAE5 0%, #F5D5CB 100%)',
    ink: '#6B2410',
    scenario: {
      context: 'recruiter',
      incoming: 'Thanks for connecting! Share your availability for a quick call.',
      draft: 'mam internship ke liye apply kiya tha thursday 3pm free hu call ke liye',
      outcome: 'more_confident',
    },
  },
  {
    id: 'family',
    filter: 'For Family & Elders',
    title: 'Vani for Family & Everyday Chat',
    desc: 'Keep Hinglish warmth alive for friends, or enable Elder-Friendly mode with larger keys and plain-language clarity.',
    pill: 'Warm & Human',
    bg: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)',
    ink: '#6B1D45',
    scenario: {
      context: 'parent',
      incoming: 'Dinner ke liye kab tak ghar aaoge?',
      draft: 'aaj traffic bahut hai 9pm tak ghar aa jaunga',
      outcome: 'warmer',
      generationMode: 'elder_friendly',
    },
  },
];

const PERK_OPTIONS = [
  { id: 'Diplomatic', desc: 'De-escalate urgent asks for clients & professors' },
  { id: 'Empathetic', desc: 'Acknowledge feelings before stating constraints' },
  { id: 'Concise', desc: 'Strip filler words for crisp Slack/WhatsApp chats' },
  { id: 'Confident', desc: 'Active voice with zero apologetic hedging' },
  { id: 'Gen-Z Crisp', desc: 'Natural casual vibe with zero stiffness' },
  { id: 'Elder-Friendly', desc: 'High-clarity vocabulary & larger touch targets' },
] as const;

const TRANSCRIPT_PRESETS = [
  {
    label: 'Prof. Mehta Extension',
    ctx: 'professor' as CommunicationContext,
    text: 'Prof. Mehta: Please confirm if your team is submitting the capstone report tomorrow.\nYou: Sir kal tabiyat thodi kharab hai, viral fever tha. By Friday 4 PM submit kar denge.',
  },
  {
    label: 'Client Release Delay',
    ctx: 'client' as CommunicationContext,
    text: 'Rohan (Client): Are we launching on Friday?\nYou: Friday tight hoga, Monday safe launch rahega. Friday 5 PM preview link bhej dunga.',
  },
  {
    label: 'Standup Voice Note',
    ctx: 'manager' as CommunicationContext,
    text: 'Ananya: Share release metrics before standup.\nYou: API latency 2ms pe aa gaya hai, extension build ready hai, 4 PM review call rakh sakte hain.',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'How is Vani different from ChatGPT or Gemini web apps?',
    a: 'ChatGPT forces you to leave WhatsApp or Gmail, paste context, explain who you are texting, and copy the result back. Vani lives directly inside your Android keyboard, Chrome Extension, and Web Companion—detecting script and tone friction in under 2ms and rewriting in place with 1-tap Undo.',
  },
  {
    q: 'What happens when I write in Hinglish or regional languages?',
    a: 'Vani’s Tier-1 local detector recognizes 20+ languages and code-mixed scripts (Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Punjabi, Kannada, Malayalam, Urdu, and more). Our SOV-to-SVO linguistic engine + neural router translates intent cleanly—or preserves natural Hinglish when texting friends.',
  },
  {
    q: 'Are my banking passwords or private messages recorded?',
    a: 'No. Vani never runs background keystroke logging. Password fields (isSecureTextEntry / type="password") and banking domains (hdfcbank.com, chase.com, etc.) are blocked by default, and drafts are only analyzed when you explicitly trigger a refinement.',
  },
  {
    q: 'Does Vani preserve numbers, dates, and exact times?',
    a: 'Yes. Every transformation passes through our Semantic Preservation Guardrail that verifies original numbers, deadlines (like "4 PM" or "tomorrow"), and commitments remain intact.',
  },
] as const;

function SituationInteractiveCard({
  client,
  card,
  onLaunchDemo,
}: {
  client: VaniClient;
  card: (typeof SITUATION_CARDS)[number];
  onLaunchDemo: (s?: ShowcaseScenarioLaunch) => void;
}) {
  const [draft, setDraft] = useState(card.scenario.draft);
  const [tone, setTone] = useState<SayItBetterOutcome>(card.scenario.outcome);
  const [lang, setLang] = useState<'en-IN' | 'hi-Latn'>('en-IN');
  const [preview, setPreview] = useState<string>('');
  const [busy, setBusy] = useState(false);

  async function runCardPreview(nextTone: SayItBetterOutcome, nextLang: 'en-IN' | 'hi-Latn') {
    setTone(nextTone);
    setLang(nextLang);
    if (!draft.trim()) return;
    setBusy(true);
    try {
      const data = await client.transform(
        {
          text: draft,
          action: 'say_it_better',
          outcome: nextTone,
          context: card.scenario.context,
          target_language: nextLang,
          preserve_mixed_language: nextLang === 'hi-Latn',
          generation_mode: card.scenario.generationMode || 'standard',
          variant_count: 1,
          client_platform: 'web_dashboard',
        },
        { cancelPrevious: false }
      );
      setPreview(data.primary.text);
    } catch {
      // ignore offline
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="flex flex-col justify-between rounded-[24px] p-5 shadow-sm transition hover:shadow-md sm:p-6"
      style={{ background: card.bg, color: card.ink }}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-white/80 px-3 py-0.5 text-[11px] font-bold">
            {card.pill}
          </span>
          <button
            type="button"
            onClick={() => runCardPreview(tone, lang === 'en-IN' ? 'hi-Latn' : 'en-IN')}
            className="rounded-full bg-black/10 px-2.5 py-0.5 text-[11px] font-bold hover:bg-black/20"
          >
            🌐 {lang === 'en-IN' ? 'EN-IN' : 'Hinglish'}
          </button>
        </div>
        <h3 className="mt-3 font-editorial text-2xl font-normal">{card.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed opacity-90 sm:text-sm">{card.desc}</p>

        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={`${card.title} draft`}
          className="mt-3 w-full rounded-xl border border-black/15 bg-white/85 p-2.5 text-xs text-[#1E1915]"
        />

        <div className="mt-2 flex flex-wrap gap-1.5">
          {(
            [
              ['more_polite', 'Polite'],
              ['softer', 'Softer'],
              ['more_confident', 'Confident'],
              ['shorter', 'Shorter'],
            ] as const
          ).map(([o, lbl]) => (
            <button
              key={o}
              type="button"
              onClick={() => runCardPreview(o, lang)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                tone === o && preview ? 'bg-black text-white' : 'bg-white/75 text-[#1E1915] hover:bg-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {(busy || preview) && (
          <div className="mt-2.5 rounded-xl border border-black/10 bg-white/90 p-2.5 text-xs text-[#1E1915]">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-70">
              <span>{busy ? 'Refining…' : 'Live Preview'}</span>
              {preview && (
                <button
                  type="button"
                  onClick={() => speakQuick(preview)}
                  className="inline-flex items-center gap-1 underline"
                >
                  <Volume2 className="h-3 w-3" /> Speak
                </button>
              )}
            </div>
            {!busy && <p className="mt-1 font-medium">{preview}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-black/10 pt-3">
        <button
          type="button"
          onClick={() => runCardPreview(tone, lang)}
          className="text-xs font-bold underline"
        >
          {busy ? 'Updating…' : 'Preview Here'}
        </button>
        <button
          type="button"
          onClick={() =>
            onLaunchDemo({
              ...card.scenario,
              draft,
              outcome: tone,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-black/85 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-black"
        >
          Open in Keyboard <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ProductShowcaseView({
  client,
  engineInfo,
  activePerks,
  intensity,
  generationMode,
  onTogglePerk,
  onChangeIntensity,
  onChangeGenerationMode,
  onLaunchDemo,
  onOpenOnboarding,
  onOpenStudio,
}: ProductShowcaseViewProps) {
  // Hero Live Phone Interactive State
  const [heroDraft, setHeroDraft] = useState('kal report bhej do bahut jaldi chahiye');
  const [heroUndo, setHeroUndo] = useState<string | null>(null);
  const [heroCtx, setHeroCtx] = useState<CommunicationContext>('client');
  const [heroMode, setHeroMode] = useState<'listen' | 'hinglish' | 'tone' | 'elder'>('listen');
  const [heroLocal, setHeroLocal] = useState<LocalSuggestResponse | null>(null);
  const [heroResult, setHeroResult] = useState<TransformResponse | null>(null);
  const [heroBusy, setHeroBusy] = useState(false);
  const [heroListening, setHeroListening] = useState(false);

  // Perks Live Preview State
  const [perkSampleInput, setPerkSampleInput] = useState('kal report bhej do bahut jaldi chahiye');
  const [perkPreview, setPerkPreview] = useState<string>('');
  const [perkBusy, setPerkBusy] = useState(false);

  // Summarizer State
  const [transcriptInput, setTranscriptInput] = useState<string>(TRANSCRIPT_PRESETS[0].text);
  const [summaryCtx, setSummaryCtx] = useState<CommunicationContext>(TRANSCRIPT_PRESETS[0].ctx);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryOut, setSummaryOut] = useState<SummarizeResponse | null>(null);

  // Situations & FAQ State
  const [situationFilter, setSituationFilter] = useState<string>('All');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number>(0);

  // Live Hero <2ms local suggest
  useEffect(() => {
    if (heroDraft.trim().length < 4) {
      setHeroLocal(null);
      return;
    }
    const timer = window.setTimeout(() => {
      client
        .suggestLocal({
          text: heroDraft,
          context: heroCtx,
          target_language: heroMode === 'hinglish' ? 'hi-Latn' : 'en-IN',
          generation_mode: heroMode === 'elder' ? 'elder_friendly' : generationMode,
        })
        .then(setHeroLocal)
        .catch(() => {});
    }, 180);
    return () => window.clearTimeout(timer);
  }, [client, heroDraft, heroCtx, heroMode, generationMode]);

  // Live Perks Preview (auto-updates when perks or intensity change!)
  useEffect(() => {
    if (!perkSampleInput.trim()) return;
    const timer = window.setTimeout(async () => {
      setPerkBusy(true);
      try {
        const res = await client.transform({
          text: perkSampleInput,
          action: 'say_it_better',
          outcome: activePerks.includes('Confident')
            ? 'more_confident'
            : activePerks.includes('Empathetic')
              ? 'more_empathetic'
              : activePerks.includes('Concise')
                ? 'shorter'
                : 'more_diplomatic',
          context: 'client',
          target_language: 'en-IN',
          generation_mode: generationMode,
          custom_instruction: [
            activePerks.length ? `Perks: ${activePerks.join(', ')}` : '',
            intensity <= 33 ? 'Light grammar fix' : intensity >= 75 ? 'Executive polish' : '',
          ]
            .filter(Boolean)
            .join('. '),
          variant_count: 1,
          client_platform: 'web_dashboard',
        }, { cancelPrevious: false });
        setPerkPreview(res.primary.text);
      } catch {
        // ignore
      } finally {
        setPerkBusy(false);
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [client, perkSampleInput, activePerks, intensity, generationMode]);

  async function runHeroRefine(
    overrideText?: string,
    overrideCtx?: CommunicationContext,
    overrideOutcome: SayItBetterOutcome = 'more_polite',
    overrideLang?: string
  ) {
    const txt = (overrideText ?? heroDraft).trim();
    if (!txt) return;
    setHeroBusy(true);
    try {
      const res = await client.transform({
        text: txt,
        action: 'say_it_better',
        outcome: overrideOutcome,
        context: overrideCtx ?? heroCtx,
        target_language: overrideLang ?? (heroMode === 'hinglish' ? 'hi-Latn' : 'en-IN'),
        preserve_mixed_language: (overrideLang ?? (heroMode === 'hinglish' ? 'hi-Latn' : 'en-IN')) === 'hi-Latn',
        generation_mode: heroMode === 'elder' ? 'elder_friendly' : generationMode,
        variant_count: 3,
        client_platform: 'web_dashboard',
      });
      setHeroResult(res);
      if (heroUndo === null) setHeroUndo(heroDraft);
      setHeroDraft(res.primary.text);
    } catch {
      // ignore
    } finally {
      setHeroBusy(false);
    }
  }

  function startHeroMic() {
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
    if (!Rec) return;
    setHeroListening(true);
    const rec = new Rec();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let combined = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        combined += `${ev.results[i]?.[0]?.transcript || ''} `;
      }
      if (combined.trim()) setHeroDraft(combined.trim());
    };
    rec.onerror = () => setHeroListening(false);
    rec.onend = () => setHeroListening(false);
    try {
      rec.start();
    } catch {
      setHeroListening(false);
    }
  }

  async function runThreadSummary() {
    if (!transcriptInput.trim()) return;
    setSummaryLoading(true);
    try {
      const out = await client.summarize({
        text: transcriptInput,
        context: summaryCtx,
        target_language: 'en-IN',
      });
      setSummaryOut(out);
    } catch {
      // ignore
    } finally {
      setSummaryLoading(false);
    }
  }

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const filteredSituations =
    situationFilter === 'All'
      ? SITUATION_CARDS
      : SITUATION_CARDS.filter((s) => s.filter === situationFilter);

  const filteredFaqs = FAQ_ITEMS.filter(
    (f) =>
      !faqQuery.trim() ||
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-8">
      {/* Sticky Quick-Jump Interactive Section Rail */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--vani-border)] bg-vani-surface px-4 py-2.5 shadow-sm">
        <span className="text-[11px] font-bold uppercase tracking-wider text-vani-terracotta">
          Interactive Page Sections:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['sec-hero', 'Live Hero Phone'],
              ['sec-friction', 'Friction Lab'],
              ['sec-steps', '3-Step Sandbox'],
              ['sec-perks', 'Perks & Summary'],
              ['sec-situations', 'Situations Lab'],
              ['sec-privacy', 'Privacy & Roadmap'],
              ['sec-faq', 'FAQ'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="rounded-full border border-[var(--vani-border)] bg-vani-canvas px-3 py-1 text-xs font-semibold text-vani-inkSoft transition hover:border-[#B34222] hover:text-vani-ink"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. INTERACTIVE COSMIC HERO + LIVE PHONE COMPOSER + ORBITING CARDS */}
      <section
        id="sec-hero"
        className="vani-cosmic-hero relative overflow-hidden rounded-[28px] border border-white/10 px-6 py-10 shadow-2xl sm:px-10 sm:py-12"
      >
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-[#F6F0E6]/90 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-[#EE7B5A]" />
            <span>Tier-1 Local NLP (&lt;2ms) + Gemini / Groq Router · {engineInfo}</span>
          </div>

          <h1 className="mt-4 font-editorial text-4xl font-normal tracking-tight text-white sm:text-5xl md:text-6xl">
            Know the right words,{' '}
            <span className="bg-gradient-to-r from-[#EE7B5A] via-[#F7B299] to-[#5EC29F] bg-clip-text text-transparent">
              at the right moment.
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            Every section on this page is live—type or speak directly inside the Cosmic Phone below, test tone friction, stream suggestions, and explore scenarios without leaving the page.
          </p>

          {/* Interactive Hero Mode Pills */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(
              [
                ['listen', 'Live Listening'],
                ['hinglish', 'Hinglish Mode'],
                ['tone', 'Executive Tone'],
                ['elder', 'Elder Friendly'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setHeroMode(m);
                  if (m === 'elder') onChangeGenerationMode('elder_friendly');
                  else if (generationMode === 'elder_friendly') onChangeGenerationMode('standard');
                }}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  heroMode === m
                    ? 'bg-[#EE7B5A] text-[#171411]'
                    : 'border border-white/20 bg-white/5 text-white/80 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchDemo()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B34222] px-6 py-2 text-sm font-semibold text-white shadow-lg transition hover:bg-[#98361A]"
            >
              <Keyboard className="h-4 w-4" /> Full QWERTY Phone Demo <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
            >
              3D Onboarding &amp; Sign In
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/5"
            >
              Full Writing Studio
            </button>
          </div>
        </div>

        {/* Central Interactive Phone + 4 Orbiting Clickable Suggestion Cards */}
        <div className="relative mx-auto mt-10 max-w-4xl">
          <div className="mx-auto flex max-w-[330px] flex-col items-center rounded-[34px] border-2 border-white/20 bg-[#141218]/95 p-4 text-center shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur">
            {/* Dynamic Island */}
            <div className="mb-3 flex items-center gap-2 rounded-full bg-black px-3.5 py-1 text-[10px] font-semibold text-white/90">
              <span className={`h-2 w-2 rounded-full ${heroBusy || heroListening ? 'animate-pulse bg-[#EE7B5A]' : 'bg-[#5EC29F]'}`} />
              {heroBusy
                ? 'Refining live…'
                : heroLocal
                  ? `${heroLocal.detected_language} · Clarity ${heroLocal.clarity_score ?? 84}/100`
                  : 'Vani Listening · <2ms'}
            </div>

            <VaniCompanionOrb
              size="sm"
              listening={heroListening || heroMode === 'listen'}
              moodLabel={heroMode === 'hinglish' ? 'Hinglish Preserved' : heroMode === 'elder' ? 'Elder Clarity' : `${heroCtx} context`}
            />

            {/* Live Interactive Input Inside Hero Phone */}
            <div className="mt-3 w-full space-y-2 text-left">
              <textarea
                rows={2}
                value={heroDraft}
                onChange={(e) => setHeroDraft(e.target.value)}
                aria-label="Hero live phone draft"
                placeholder="Type Hinglish or click an orbiting card..."
                className="w-full rounded-xl border border-white/15 bg-white/10 p-2.5 text-xs text-white placeholder:text-white/45"
              />
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={startHeroMic}
                    aria-label="Hero phone voice input"
                    className={`rounded-full p-1.5 ${heroListening ? 'bg-[#B34222] text-white' : 'bg-white/10 text-white/85 hover:bg-white/20'}`}
                  >
                    {heroListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakQuick(heroDraft)}
                    aria-label="Speak hero text"
                    className="rounded-full bg-white/10 p-1.5 text-white/85 hover:bg-white/20"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  {heroUndo !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroDraft(heroUndo);
                        setHeroUndo(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold text-white"
                    >
                      <RotateCcw className="h-3 w-3" /> Undo
                    </button>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => runHeroRefine(undefined, undefined, 'more_polite')}
                    disabled={heroBusy}
                    className="rounded-full bg-[#B34222] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#98361A]"
                  >
                    Polite
                  </button>
                  <button
                    type="button"
                    onClick={() => runHeroRefine(undefined, undefined, 'softer')}
                    disabled={heroBusy}
                    className="rounded-full bg-[#1F5B48] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#174637]"
                  >
                    Softer
                  </button>
                </div>
              </div>
              {heroResult && (
                <div className="flex items-center justify-between text-[10px] text-[#7DE0BD]">
                  <span>✓ {heroResult.provider} ({heroResult.latency_ms}ms)</span>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchDemo({
                        context: heroCtx,
                        incoming: 'Live Hero Draft',
                        draft: heroDraft,
                        outcome: 'more_polite',
                      })
                    }
                    className="underline"
                  >
                    Open Full Keyboard →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4 Orbiting Clickable Suggestion Toasts (Update Hero Live!) */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:mt-0">
            {ORBIT_SUGGESTIONS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setHeroCtx(card.scenario.context);
                  setHeroUndo(card.scenario.draft);
                  setHeroDraft(card.scenario.draft);
                  runHeroRefine(
                    card.scenario.draft,
                    card.scenario.context,
                    card.scenario.outcome,
                    card.scenario.generationMode === 'elder_friendly' ? 'en-IN' : undefined
                  );
                }}
                style={{ animationDelay: `${idx * 0.45}s` }}
                className={`vani-orbit-card rounded-2xl border border-white/15 bg-white/10 p-3.5 text-left text-white backdrop-blur-md transition hover:border-[#EE7B5A] hover:bg-white/15 lg:absolute lg:w-72 ${card.posClass}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#F7B299]">{card.title}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80">
                    Tap to Run
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-snug text-white/85">{card.text}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE PROBLEM & FRICTION LAB */}
      <InteractiveProblemFixer client={client} onLaunchDemo={onLaunchDemo} />

      {/* 3. INTERACTIVE 3-STEP PIPELINE SANDBOX */}
      <InteractiveThreeStepSandbox client={client} />

      {/* 4. INTERACTIVE PERKS (WITH LIVE PREVIEW) + THREAD SUMMARIZER (WITH PRESETS) */}
      <section id="sec-perks" className="grid gap-6 lg:grid-cols-2" aria-label="Interactive Perks and Conversation Summarizer">
        {/* Left Bento: Perks + Intensity + Instant Live Output */}
        <div className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-primary-soft)] px-3 py-0.5 text-xs font-semibold text-vani-terracotta">
              <Sliders className="h-3.5 w-3.5" /> Persona &amp; Tone Perks
            </span>
            <span className="text-xs font-semibold text-vani-sage">Live Synced</span>
          </div>
          <h3 className="mt-3 font-editorial text-2xl font-normal">Customize how Vani behaves</h3>
          <p className="mt-1 text-xs text-vani-inkSoft">
            Toggle perks or slide intensity—watch the live preview below adapt immediately.
          </p>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {PERK_OPTIONS.map((perk) => {
              const active = activePerks.includes(perk.id);
              return (
                <button
                  key={perk.id}
                  type="button"
                  onClick={() => {
                    onTogglePerk(perk.id);
                    if (perk.id === 'Elder-Friendly') {
                      onChangeGenerationMode(generationMode === 'elder_friendly' ? 'standard' : 'elder_friendly');
                    } else if (perk.id === 'Gen-Z Crisp') {
                      onChangeGenerationMode(generationMode === 'gen_z' ? 'standard' : 'gen_z');
                    }
                  }}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-[#B34222] bg-[var(--vani-accent-primary-soft)]'
                      : 'border-[var(--vani-border)] bg-vani-canvas hover:border-[var(--vani-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-vani-ink">
                    <span>{perk.id}</span>
                    <span className={active ? 'text-vani-terracotta' : 'text-vani-inkMuted'}>
                      {active ? 'Active ✓' : '+ Add'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-vani-inkSoft">{perk.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-[var(--vani-border)] bg-vani-canvas p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Rewrite Intensity</span>
              <span className="text-vani-terracotta">
                {intensity <= 33 ? 'Light Grammar Fix' : intensity <= 66 ? 'Balanced Polish' : 'Executive Rewrite'} ({intensity}%)
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={intensity}
              aria-label="Rewrite intensity"
              onChange={(e) => onChangeIntensity(Number(e.target.value))}
              className="mt-2 w-full accent-[#B34222]"
            />
          </div>

          {/* Live Perk Output Box */}
          <div className="mt-4 space-y-2 rounded-xl border border-[var(--vani-border-strong)] bg-vani-canvas p-3.5 text-xs">
            <input
              type="text"
              value={perkSampleInput}
              onChange={(e) => setPerkSampleInput(e.target.value)}
              aria-label="Perk sample thought"
              className="w-full rounded-lg border border-[var(--vani-border)] bg-vani-surface px-2.5 py-1.5 text-xs text-vani-ink"
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-semibold text-vani-sage">
                {perkBusy ? 'Updating preview…' : perkPreview || 'Adjust perks above to preview'}
              </span>
              {perkPreview && (
                <button
                  type="button"
                  onClick={() => speakQuick(perkPreview)}
                  className="shrink-0 rounded-full border border-[var(--vani-border)] px-2.5 py-1 font-semibold hover:border-[#B34222]"
                >
                  <Volume2 className="inline h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Bento: Thread & Voice Transcript Summarizer */}
        <div className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-confirm-soft)] px-3 py-0.5 text-xs font-semibold text-[var(--vani-accent-confirm-soft-fg)]">
              <FileText className="h-3.5 w-3.5" /> Transcription &amp; Thread Summary
            </span>
            <span className="text-xs font-semibold text-vani-inkMuted">POST /v1/summarize</span>
          </div>
          <h3 className="mt-3 font-editorial text-2xl font-normal">Turn messy chats into action items</h3>

          {/* 1-Click Transcript Presets */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {TRANSCRIPT_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setTranscriptInput(p.text);
                  setSummaryCtx(p.ctx);
                  setSummaryOut(null);
                }}
                className={`vani-chip ${transcriptInput === p.text ? 'is-active' : ''}`}
                style={{ minHeight: '28px', padding: '2px 10px', fontSize: '11px' }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            value={transcriptInput}
            onChange={(e) => setTranscriptInput(e.target.value)}
            aria-label="Conversation transcript to summarize"
            className="mt-3 w-full rounded-xl border border-[var(--vani-border-strong)] bg-vani-canvas p-3 text-xs leading-relaxed text-vani-ink"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runThreadSummary}
              disabled={summaryLoading || !transcriptInput.trim()}
              className="vani-btn vani-btn--confirm"
            >
              {summaryLoading ? 'Summarizing…' : 'Summarize & Extract Actions'}
            </button>
            {summaryOut && (
              <span className="text-xs font-semibold text-vani-sage">
                Detected: {summaryOut.detected_language} · {summaryOut.latency_ms}ms
              </span>
            )}
          </div>

          {summaryOut && (
            <div className="mt-4 space-y-2 rounded-xl border border-[var(--vani-border)] bg-vani-canvas p-4 text-xs">
              <div>
                <strong className="text-vani-terracotta">Summary:</strong>{' '}
                <span className="text-vani-ink">{summaryOut.summary}</span>
              </div>
              {summaryOut.action_items.length > 0 && (
                <div>
                  <strong className="text-vani-sage">Action Items:</strong>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-vani-inkSoft">
                    {summaryOut.action_items.map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--vani-border)] pt-2">
                <span className="text-vani-inkSoft">
                  <strong>Quick Reply:</strong> {summaryOut.suggested_reply}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchDemo({
                      context: summaryCtx,
                      incoming: transcriptInput.split('\n')[0] || '',
                      draft: summaryOut.suggested_reply,
                      outcome: 'more_polite',
                    })
                  }
                  className="font-bold text-vani-terracotta underline"
                >
                  Load in Keyboard →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. INTERACTIVE SITUATION CARDS LAB */}
      <section id="sec-situations" className="space-y-4" aria-label="Vani for All Situations">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-normal sm:text-3xl">
              Vani for all kinds of situations
            </h2>
            <p className="text-sm text-vani-inkSoft">
              Edit any card, switch tone (`Polite`, `Softer`, `Confident`), toggle EN/Hinglish, or launch in the full phone keyboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'For Academics', 'For Work & Clients', 'For Interviews', 'For Family & Elders'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSituationFilter(f)}
                className={`vani-chip ${situationFilter === f ? 'is-active' : ''}`}
                style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredSituations.map((card) => (
            <SituationInteractiveCard key={card.id} client={client} card={card} onLaunchDemo={onLaunchDemo} />
          ))}
        </div>
      </section>

      {/* 6. INTERACTIVE PRIVACY GUARD TESTER & FUTURE ROADMAP */}
      <InteractivePrivacyAndRoadmap />

      {/* 7. SEARCHABLE FAQ ACCORDION */}
      <section
        id="sec-faq"
        className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)] sm:p-8"
      >
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center font-editorial text-2xl font-normal sm:text-3xl">
            Frequently asked questions
          </h2>
          <div className="relative mt-4">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-vani-inkMuted" />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search questions (e.g. Hinglish, banking, numbers, ChatGPT)..."
              aria-label="Search FAQs"
              className="w-full rounded-full border border-[var(--vani-border-strong)] bg-vani-canvas py-2 pl-10 pr-4 text-sm text-vani-ink"
            />
          </div>

          <div className="mt-5 divide-y divide-[var(--vani-border)]">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-vani-ink"
                  >
                    <span>{item.q}</span>
                    {isOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed text-vani-inkSoft sm:text-sm">{item.a}</p>
                  )}
                </div>
              );
            })}
            {filteredFaqs.length === 0 && (
              <p className="py-4 text-center text-xs text-vani-inkMuted">No matching FAQ found.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
