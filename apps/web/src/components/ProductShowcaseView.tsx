import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Globe2,
  Keyboard,
  Lock,
  Mic,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  CommunicationContext,
  GenerationMode,
  SayItBetterOutcome,
  SummarizeResponse,
} from '../../../../packages/shared-types/index';
import { VaniClient } from '../../../../packages/sdk-client/index';
import { VaniCompanionOrb } from './VaniCompanionOrb';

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
    tag: 'Polite · 1.2ms',
    text: '“Sir kal assignment submit nahi kar paunga…” → “Dear Professor, I am unwell with a viral fever. May I submit tomorrow’s assignment a day late?”',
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
    text: '“kal report bhej do bahut jaldi chahiye” → “Could you please share tomorrow’s report at your earliest convenience?”',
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
    text: 'Keeps natural Hinglish warmth intact while cleaning flow for WhatsApp & Telegram chats.',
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
    text: 'Enlarges tap targets and transforms dense messages into crystal-clear, simple everyday phrasing.',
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

const ANXIETY_MARQUEE = [
  'Will I sound rude to my manager?',
  'Grammar anxiety in English emails',
  'Switching to ChatGPT breaks my WhatsApp flow',
  'Thinking in Hindi/Marathi, typing in English',
  'How do I decline a client deadline politely?',
  'Parents struggle with complex AI prompt boxes',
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
    desc: 'Turn rushed Hinglish notes about extensions, attendance, or project doubts into respectful academic emails without losing dates or facts.',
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
    desc: 'Soften urgent imperatives like “jaldi bhej do” into confident, diplomatic client follow-ups directly inside WhatsApp Web, Slack, or Gmail.',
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
    desc: 'Craft crisp LinkedIn replies, portfolio follow-ups, and interview scheduling notes that sound naturally confident—never robotic.',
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
    desc: 'Keep Hinglish warmth alive for friends, or enable Elder-Friendly mode with larger keys and plain-language explanations for parents.',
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
  { id: 'Gen-Z Crisp', desc: 'Natural lowercase/casual vibe with zero stiffness' },
  { id: 'Elder-Friendly', desc: 'High-clarity vocabulary & larger touch targets' },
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
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(2);
  const [situationFilter, setSituationFilter] = useState<string>('All');
  const [openFaq, setOpenFaq] = useState<number>(0);

  // Live Conversation Summarizer (inspired by Video 2's Transcription & Summaries card)
  const [transcriptInput, setTranscriptInput] = useState(
    'Prof. Mehta: Please confirm if your team is submitting the capstone report tomorrow.\nYou: Sir kal tabiyat thodi kharab hai, viral fever tha. By Friday 4 PM submit kar denge.\nProf. Mehta: Okay, send the draft slides before Thursday evening.'
  );
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryOut, setSummaryOut] = useState<SummarizeResponse | null>(null);

  async function runThreadSummary() {
    if (!transcriptInput.trim()) return;
    setSummaryLoading(true);
    try {
      const out = await client.summarize({
        text: transcriptInput,
        context: 'professor',
        target_language: 'en-IN',
      });
      setSummaryOut(out);
    } catch {
      // ignore transient error
    } finally {
      setSummaryLoading(false);
    }
  }

  const filteredSituations =
    situationFilter === 'All'
      ? SITUATION_CARDS
      : SITUATION_CARDS.filter((s) => s.filter === situationFilter);

  return (
    <div className="space-y-12 pb-8">
      {/* 1. COSMIC HERO SECTION (Video 2 Hero + Video 1 Companion Orb) */}
      <section className="vani-cosmic-hero relative overflow-hidden rounded-[28px] border border-white/10 px-6 py-12 shadow-2xl sm:px-10 sm:py-14">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-[#F6F0E6]/90 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-[#EE7B5A]" />
            <span>Tier-1 Local NLP (&lt;2ms) + Gemini / Groq Router · {engineInfo}</span>
          </div>

          <h1 className="mt-5 font-editorial text-4xl font-normal tracking-tight text-white sm:text-5xl md:text-6xl">
            Know the right words,{' '}
            <span className="bg-gradient-to-r from-[#EE7B5A] via-[#F7B299] to-[#5EC29F] bg-clip-text text-transparent">
              at the right moment.
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
            Think naturally in Hindi, Hinglish, Marathi, or rough English. Vani lives inside your keyboard and browser to turn raw thoughts into confident, relationship-aware messages—without ever switching apps.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchDemo()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#B34222] px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#98361A]"
            >
              <Keyboard className="h-4 w-4" />
              Try Live Keyboard Demo
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
            >
              3D Onboarding &amp; Sign In
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white/85 transition hover:bg-white/5"
            >
              Open Full Writing Studio
            </button>
          </div>
        </div>

        {/* Central Phone Mockup + Orbiting Suggestion Cards (Video 2 Signature Hero) */}
        <div className="relative mx-auto mt-12 max-w-4xl">
          <div className="mx-auto flex max-w-[290px] flex-col items-center rounded-[36px] border-2 border-white/20 bg-[#141218]/90 p-5 text-center shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur">
            {/* Dynamic Island */}
            <div className="mb-4 flex items-center gap-2 rounded-full bg-black px-3.5 py-1 text-[11px] font-semibold text-white/90">
              <span className="h-2 w-2 rounded-full bg-[#5EC29F]" />
              Vani Listening · &lt;2ms
            </div>
            <VaniCompanionOrb size="sm" listening moodLabel="Tap any orbiting card" />
            <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
              {[18, 28, 14, 32, 20, 26, 14].map((h, i) => (
                <span
                  key={i}
                  className="vani-wave-bar w-1 rounded-full bg-[#EE7B5A]"
                  style={{ height: `${h}px`, animationDelay: `${i * 0.12}s` }}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-white/70">
              “Click any floating suggestion around me to load it live inside the keyboard.”
            </p>
          </div>

          {/* 4 Orbiting Clickable Suggestion Toasts */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:mt-0">
            {ORBIT_SUGGESTIONS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onLaunchDemo(card.scenario)}
                style={{ animationDelay: `${idx * 0.45}s` }}
                className={`vani-orbit-card rounded-2xl border border-white/15 bg-white/10 p-3.5 text-left text-white backdrop-blur-md transition hover:border-[#EE7B5A] hover:bg-white/15 lg:absolute lg:w-72 ${card.posClass}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#F7B299]">{card.title}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80">
                    {card.tag}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-snug text-white/85">{card.text}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. PROBLEM VISUALIZATION + SOCIAL FRICTION MARQUEE (Video 2 00:04-00:08) */}
      <section className="rounded-[28px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)] sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-editorial text-2xl font-normal sm:text-3xl">
            Wish you could express any thought, to anyone, without freezing?
          </h2>
          <p className="mt-2 text-sm text-vani-inkSoft">
            Most multilingual communicators know *exactly* what they want to say—they just lose momentum translating tone under pressure.
          </p>
        </div>

        <div className="mt-8 grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="rounded-2xl border border-[#C4B5FD] bg-[#EDE9FE] p-6 text-[#2D1E5F] shadow-sm md:-rotate-1">
            <div className="text-xs font-bold uppercase tracking-wider opacity-75">The Brain Freeze</div>
            <p className="mt-2 text-sm leading-relaxed">
              You think clearly in Hindi, Marathi, or Hinglish—but typing a formal reply to a professor or client triggers hesitation and clunky literal translations.
            </p>
          </div>

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vani-accent-primary-soft)] font-editorial text-xl font-bold text-vani-terracotta">
            ?
          </div>

          <div className="rounded-2xl border border-[#BAE6FD] bg-[#E0F2FE] p-6 text-[#0C3B5E] shadow-sm md:rotate-1">
            <div className="text-xs font-bold uppercase tracking-wider opacity-75">The Tab-Switching Tax</div>
            <p className="mt-2 text-sm leading-relaxed">
              Chats move in real time. Leaving WhatsApp or Gmail to open a separate AI chatbot, explain your context, and copy-paste back breaks your natural flow.
            </p>
          </div>
        </div>

        {/* Scrolling Friction Pills Marquee */}
        <div className="mt-8 overflow-hidden rounded-2xl bg-[#171411] py-5 text-[#F6F0E6]">
          <p className="mb-3 px-4 text-center text-xs font-semibold uppercase tracking-wider text-white/70">
            Reduce communication anxiety—you always have Vani inside your keyboard
          </p>
          <div className="vani-marquee-wrap">
            <div className="vani-marquee-track">
              {[...ANXIETY_MARQUEE, ...ANXIETY_MARQUEE].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs text-white/85"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EE7B5A]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW VANI WORKS WITH YOU — INTERACTIVE 3-STEP FLOW (Video 2 00:13-00:21) */}
      <section className="rounded-[28px] bg-[#171411] p-6 text-[#F6F0E6] shadow-[var(--vani-shadow-card)] sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#EE7B5A]">
              How Vani Works With You
            </span>
            <h2 className="mt-1 font-editorial text-2xl font-normal text-white sm:text-3xl">
              Three discreet steps inside every chat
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

        <div className="mt-8 grid items-center gap-8 md:grid-cols-2">
          <div className="space-y-3">
            {[
              {
                num: 1 as const,
                icon: Mic,
                title: '1. Type or Speak Naturally',
                desc: 'Draft in Hinglish, Hindi, Marathi, or rough voice dictation. Local Tier-1 NLP detects script, context, and tone friction in under 2ms with zero network lag.',
              },
              {
                num: 2 as const,
                icon: Zap,
                title: '2. Instant Tone & Context Suggestions',
                desc: 'Tap Polite, Softer, Confident, Diplomatic, or Shorter right above the QWERTY keys. Our Complexity Router streams polished options while keeping dates and numbers intact.',
              },
              {
                num: 3 as const,
                icon: Smartphone,
                title: '3. Insert Discreetly In-Place',
                desc: 'The active chat box updates atomically via InputConnection (Android) or Shadow DOM (Chrome Extension)—always keeping a 1-tap Undo safety net.',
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

          {/* Interactive Step Visual Preview */}
          <div className="rounded-3xl border border-white/15 bg-black/50 p-6 text-center">
            {activeStep === 1 && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-[#5EC29F]">
                  <span className="h-2 w-2 rounded-full bg-[#5EC29F]" />
                  Tier-1 Local Script Detector · 1.4ms
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left text-sm text-white/90">
                  “Sir kal assignment submit nahi kar paunga because viral fever tha.”
                </div>
                <div className="flex flex-wrap justify-center gap-2 text-xs">
                  <span className="rounded-full bg-[#B34222]/30 px-3 py-1 text-[#F7B299]">Detected: hi-Latn+en</span>
                  <span className="rounded-full bg-[#1F5B48]/40 px-3 py-1 text-[#7DE0BD]">Context: Professor</span>
                </div>
              </div>
            )}
            {activeStep === 2 && (
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-[#F7B299]">
                  <Sparkles className="h-3.5 w-3.5" /> SSE Streaming + Semantic Guardrail
                </div>
                <div className="space-y-2 text-left">
                  <div className="rounded-xl border border-[#EE7B5A]/60 bg-[#B34222]/20 p-3 text-xs text-white">
                    <strong className="text-[#F7B299]">Polite (Professor):</strong> Dear Professor, I am unwell with a viral fever. Would it be possible to submit tomorrow’s assignment a day late?
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/80">
                    <strong className="text-[#7DE0BD]">Shorter:</strong> Sir, I have a viral fever and will submit tomorrow’s assignment a day late.
                  </div>
                </div>
              </div>
            )}
            {activeStep === 3 && (
              <div className="space-y-4">
                <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-black px-4 py-1.5 text-xs font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#5EC29F]" />
                  Dynamic Overlay · Inserted in WhatsApp
                </div>
                <p className="text-xs leading-relaxed text-white/75">
                  Replaces draft in-place without switching tabs. Tap <strong>↺ Undo</strong> anytime to revert to your original Hinglish message.
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchDemo()}
                  className="rounded-full bg-[#1F5B48] px-5 py-2 text-xs font-semibold text-white hover:bg-[#174637]"
                >
                  Test In-Place Replacement Now →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. BENTO GRID: PERSONA PERKS + VOICE/THREAD SUMMARIZER (Video 2 00:22-00:27) */}
      <section className="grid gap-6 lg:grid-cols-2" aria-label="Interactive Perks and Conversation Summarizer">
        {/* Left Bento: Customize How Vani Behaves (Perks & Intensity) */}
        <div className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-primary-soft)] px-3 py-0.5 text-xs font-semibold text-vani-terracotta">
              <Sliders className="h-3.5 w-3.5" /> Persona &amp; Tone Perks
            </span>
            <span className="text-xs font-semibold text-vani-sage">Synced to Demo &amp; Studio</span>
          </div>
          <h3 className="mt-3 font-editorial text-2xl font-normal">
            Customize how Vani behaves
          </h3>
          <p className="mt-1 text-xs text-vani-inkSoft">
            Activate behavioral perks (just like character presets) and tune rewrite intensity. These carry directly into your live keyboard transforms.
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
        </div>

        {/* Right Bento: Live Conversation & Voice Transcript Summarizer */}
        <div className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-confirm-soft)] px-3 py-0.5 text-xs font-semibold text-[var(--vani-accent-confirm-soft-fg)]">
              <FileText className="h-3.5 w-3.5" /> Transcription &amp; Thread Summary
            </span>
            <span className="text-xs font-semibold text-vani-inkMuted">POST /v1/summarize</span>
          </div>
          <h3 className="mt-3 font-editorial text-2xl font-normal">
            Turn messy chats into clear action items
          </h3>
          <p className="mt-1 text-xs text-vani-inkSoft">
            Paste a multi-message WhatsApp thread or voice-note transcript below to extract commitments and a ready-to-send reply.
          </p>

          <textarea
            rows={4}
            value={transcriptInput}
            onChange={(e) => setTranscriptInput(e.target.value)}
            aria-label="Conversation transcript to summarize"
            className="mt-4 w-full rounded-xl border border-[var(--vani-border-strong)] bg-vani-canvas p-3 text-xs leading-relaxed text-vani-ink"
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
                      context: 'professor',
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

      {/* 5. USE-CASE SITUATION CARDS (Video 2 00:31-00:33) */}
      <section className="space-y-4" aria-label="Vani for All Situations">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-normal sm:text-3xl">
              Vani for all kinds of situations
            </h2>
            <p className="text-sm text-vani-inkSoft">
              Click any card to test that exact conversation directly inside the interactive phone keyboard.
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
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-[24px] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ background: card.bg, color: card.ink }}
            >
              <div>
                <span className="inline-block rounded-full bg-white/75 px-3 py-0.5 text-[11px] font-bold">
                  {card.pill}
                </span>
                <h3 className="mt-3 font-editorial text-2xl font-normal">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed opacity-90">{card.desc}</p>
              </div>
              <div className="mt-5 flex items-center justify-between gap-2 border-t border-black/10 pt-3">
                <span className="text-xs font-medium opacity-80">
                  Draft: “{card.scenario.draft.slice(0, 42)}…”
                </span>
                <button
                  type="button"
                  onClick={() => onLaunchDemo(card.scenario)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/85 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-black"
                >
                  Try Live <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. PRIVACY & TRUST + SHIPPED VS FUTURE SCOPE ROADMAP (Video 2 00:28 & 00:37) */}
      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Privacy */}
        <div className="rounded-[24px] border border-[var(--vani-border)] bg-[var(--vani-accent-confirm-soft)] p-6 text-[var(--vani-accent-confirm-soft-fg)]">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Lock className="h-4 w-4" /> Your Data &amp; Privacy Is Top Priority
          </div>
          <h3 className="mt-2 font-editorial text-2xl font-normal">Zero background surveillance</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Explicit Trigger Only:</strong> Text is only processed when you tap a suggestion chip or press your shortcut.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Globe2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Banking &amp; Password Guard:</strong> Password inputs and financial sites are blocked automatically.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Volume2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>One-Click Erasure:</strong> Export or permanently delete your synced preferences anytime.
              </span>
            </li>
          </ul>
        </div>

        {/* Honest Shipped vs Future Scope Roadmap */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[24px] border border-[#C4B5FD] bg-[#F5F3FF] p-5 text-[#2D1E5F]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4 text-[#5B21B6]" /> Shipped &amp; Live Now
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed">
              <li>✓ <strong>&lt;2ms Local NLP + Tone Friction Radar</strong> (20+ scripts &amp; code-mixing)</li>
              <li>✓ <strong>19 Contexts &amp; 10 Emotional Tones</strong> + Semantic Guardrail</li>
              <li>✓ <strong>SSE Streaming + Model Router + LRU Cache</strong></li>
              <li>✓ <strong>Android QWERTY IME, Chrome MV3 Extension &amp; Web PWA</strong></li>
            </ul>
          </div>

          <div className="rounded-[24px] border border-[#BAE6FD] bg-[#F0F9FF] p-5 text-[#0C3B5E]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <Cpu className="h-4 w-4 text-[#0369A1]" /> Future Scope (Industry Vision)
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed">
              <li>○ <strong>On-Device WebGPU / NNAPI SLM:</strong> Fully offline 1B-3B parameter rewriting</li>
              <li>○ <strong>Contact Tone Memory Graph:</strong> Auto-remember formality per recipient</li>
              <li>○ <strong>Live Call Whisper Overlay:</strong> Real-time discreet prompts during Zoom/Meet calls</li>
              <li>○ <strong>Enterprise Zero-Retention Mode:</strong> Private VPC &amp; team style guides</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION (Video 2 00:42-00:43) */}
      <section className="rounded-[24px] border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)] sm:p-8">
        <h2 className="text-center font-editorial text-2xl font-normal sm:text-3xl">
          Frequently asked questions
        </h2>
        <div className="mx-auto mt-6 max-w-3xl divide-y divide-[var(--vani-border)]">
          {FAQ_ITEMS.map((item, idx) => {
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
                  <p className="mt-2 text-xs leading-relaxed text-vani-inkSoft sm:text-sm">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
