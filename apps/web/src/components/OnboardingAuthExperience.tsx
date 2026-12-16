import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Globe2, Keyboard, ShieldCheck, Sparkles } from 'lucide-react';
import type { AuthSession } from '../../../../packages/shared-types/index';
import { VaniApiError, VaniClient } from '../../../../packages/sdk-client/index';
import { VaniCompanionOrb } from './VaniCompanionOrb';

interface OnboardingAuthExperienceProps {
  client: VaniClient;
  token: string | null;
  sessionUser: AuthSession['user'] | null;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
  onTryDemo: () => void;
}

const ONBOARDING_SLIDES = [
  {
    kicker: 'Step 1 of 3 · Multilingual Freedom',
    title: "Speak the World's Language!",
    subtitle:
      'Think naturally in Hindi, Hinglish, Marathi, Gujarati, Tamil, or rough English. Vani transforms your raw thought into polished expression without losing your voice.',
    badge: '20+ Languages & Natural Code-Switching',
    chips: ['हिन्दी · Hindi', 'Hinglish', 'मराठी · Marathi', 'தமிழ் · Tamil', 'English (IN/US)'],
  },
  {
    kicker: 'Step 2 of 3 · Relationship Intelligence',
    title: 'Right Tone for Every Person.',
    subtitle:
      'A message to your Professor shouldn’t sound like a text to your Best Friend. Pick from 19 relationship contexts and 10 emotional tones—Polite, Softer, Diplomatic, or Gen-Z.',
    badge: '19 Relationship Contexts · Tone Radar',
    chips: ['Prof. Mehta · Polite', 'Client Rohan · Diplomatic', 'Best Friend · Hinglish', 'Elder Friendly'],
  },
  {
    kicker: 'Step 3 of 3 · Zero App Switching',
    title: 'Lives Inside Your Keyboard.',
    subtitle:
      'Never leave WhatsApp, Gmail, or LinkedIn to explain prompts to a chatbot. Refine directly inside your Android keyboard, Chrome Extension, or Live Web Companion.',
    badge: '<2ms Tier-1 Local NLP + SSE Streaming',
    chips: ['Android QWERTY IME', 'Chrome MV3 Extension', 'WhatsApp Web Overlay', '1-Tap Undo'],
  },
] as const;

const FANNED_PERSONA_DECK = [
  { label: 'Professor', sample: 'Requesting extension politely', color: '#EDE9FE', ink: '#3B2877', rot: '-12deg' },
  { label: 'Client', sample: 'Timeline & report update', color: '#DCFCE7', ink: '#16533B', rot: '-6deg' },
  { label: 'Vani Core', sample: 'Think & Express', color: '#FAEAE5', ink: '#98361A', rot: '0deg' },
  { label: 'Recruiter', sample: 'Portfolio & availability', color: '#E0F2FE', ink: '#144D73', rot: '6deg' },
  { label: 'Family', sample: 'Warm Hinglish & Hindi', color: '#FEF3C7', ink: '#784A0C', rot: '12deg' },
] as const;

export function OnboardingAuthExperience({
  client,
  token,
  sessionUser,
  onAuthenticated,
  onSignOut,
  onTryDemo,
}: OnboardingAuthExperienceProps) {
  const [phase, setPhase] = useState<'onboarding' | 'auth'>(token ? 'auth' : 'onboarding');
  const [slideIdx, setSlideIdx] = useState(0);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [selectedDeckCard, setSelectedDeckCard] = useState<string>('Vani Core');

  const slide = ONBOARDING_SLIDES[slideIdx];

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const session =
        authMode === 'register'
          ? await client.register(email, password, displayName)
          : await client.login(email, password);
      onAuthenticated(session);
    } catch (err) {
      setAuthError(err instanceof VaniApiError ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-6" aria-label="Vani 3D Onboarding and Account">
      {/* Mode Switch Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vani-accent-primary-soft)] px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-vani-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Onboarding &amp; Synced Profile
          </span>
          <h1 className="mt-1 font-editorial text-2xl font-normal sm:text-3xl">
            {phase === 'onboarding' ? 'Meet Your Multilingual Companion' : 'Sync Across Keyboard, Extension & Web'}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPhase('onboarding')}
            className={`vani-chip ${phase === 'onboarding' ? 'is-active' : ''}`}
          >
            3D Onboarding Story
          </button>
          <button
            type="button"
            onClick={() => setPhase('auth')}
            className={`vani-chip ${phase === 'auth' ? 'is-active' : ''}`}
          >
            {token ? 'Active Account' : 'Card-Deck Sign In'}
          </button>
        </div>
      </div>

      {/* Main Phone / Card Frame inspired by Video 1 */}
      <div className="mx-auto max-w-4xl overflow-hidden rounded-[28px] border border-[var(--vani-border-strong)] bg-gradient-to-b from-[#FAF3E6] via-[#FFFDF8] to-[#F4EAD8] p-5 shadow-[var(--vani-shadow-card)] dark:from-[#1F1A16] dark:via-[#171411] dark:to-[#241D18] sm:p-8">
        {phase === 'onboarding' ? (
          <div className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
            {/* Left: Segmented Story Progress + Headline + CTA */}
            <div>
              {/* Top Story Segmented Progress Bar (from Video 1) */}
              <div className="mb-6 flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
                {ONBOARDING_SLIDES.map((s, idx) => (
                  <button
                    key={s.kicker}
                    type="button"
                    aria-label={`Go to ${s.kicker}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      idx === slideIdx
                        ? 'bg-[#1E1915] dark:bg-[#F6F0E6]'
                        : idx < slideIdx
                          ? 'bg-[#B34222]'
                          : 'bg-[#1E1915]/20 dark:bg-[#F6F0E6]/20'
                    }`}
                  />
                ))}
              </div>

              <span className="text-xs font-bold uppercase tracking-wider text-vani-terracotta">
                {slide.kicker}
              </span>
              <h2 className="mt-2 font-editorial text-3xl font-normal leading-tight text-vani-ink sm:text-4xl">
                {slide.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-vani-inkSoft sm:text-base">
                {slide.subtitle}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {slide.chips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-3 py-1 text-xs font-semibold text-vani-ink shadow-sm"
                  >
                    {chip}
                  </span>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {slideIdx < ONBOARDING_SLIDES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setSlideIdx((i) => i + 1)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1E1915] px-6 py-2.5 text-sm font-semibold text-[#FAF6EE] shadow-md transition hover:opacity-90 dark:bg-[#F6F0E6] dark:text-[#171411]"
                  >
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhase('auth')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1E1915] px-6 py-2.5 text-sm font-semibold text-[#FAF6EE] shadow-md transition hover:opacity-90 dark:bg-[#F6F0E6] dark:text-[#171411]"
                  >
                    Get Started <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onTryDemo}
                  className="vani-btn vani-btn--secondary rounded-full"
                >
                  Jump to Live Keyboard Demo
                </button>
              </div>
            </div>

            {/* Right: Tactile 3D Companion Stage */}
            <div className="flex flex-col items-center justify-center rounded-[24px] border border-[var(--vani-border)] bg-gradient-to-b from-[#EDE3D2] to-[#FAF6EE] p-8 text-center shadow-inner dark:from-[#26201B] dark:to-[#1B1714]">
              <VaniCompanionOrb size="lg" listening={slideIdx === 0} moodLabel={slide.badge} />
              <div className="mt-5 grid w-full grid-cols-3 gap-2 text-center text-[11px] font-semibold text-vani-inkSoft">
                <div className="rounded-xl bg-vani-surface/80 p-2 shadow-sm">
                  <Globe2 className="mx-auto mb-1 h-4 w-4 text-vani-terracotta" />
                  20+ Scripts
                </div>
                <div className="rounded-xl bg-vani-surface/80 p-2 shadow-sm">
                  <Keyboard className="mx-auto mb-1 h-4 w-4 text-vani-sage" />
                  In-Keyboard
                </div>
                <div className="rounded-xl bg-vani-surface/80 p-2 shadow-sm">
                  <ShieldCheck className="mx-auto mb-1 h-4 w-4 text-vani-terracotta" />
                  Privacy Lock
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Phase 2: Video 1 Shared-Card Auth Screen with Fanned Persona Deck */
          <div className="mx-auto max-w-md space-y-5 text-center">
            <div className="flex flex-col items-center">
              <VaniCompanionOrb size="sm" moodLabel={token ? 'Synced Session' : 'Welcome Back to Vani'} />
              <h2 className="mt-2 font-editorial text-2xl font-normal text-vani-ink sm:text-3xl">
                {token ? 'You are Signed In' : authMode === 'login' ? 'Welcome Back to Vani' : 'Create Your Vani Profile'}
              </h2>
              <p className="mt-1 text-xs text-vani-inkSoft">
                Sync language rules, blocked banking sites &amp; 50 free daily neural refinements.
              </p>
            </div>

            {token ? (
              <div className="space-y-4 rounded-2xl border border-[var(--vani-border)] bg-vani-surface p-5 text-left shadow-sm">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 text-vani-sage" />
                  <div>
                    <div className="text-sm font-bold text-vani-ink">
                      {sessionUser ? sessionUser.display_name : 'Active Synced User'}
                    </div>
                    <div className="text-xs text-vani-inkSoft">
                      {sessionUser ? sessionUser.email : 'Preferences & Chrome Extension bridge active'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={onTryDemo} className="vani-btn vani-btn--confirm flex-1">
                    Open Live Keyboard Demo
                  </button>
                  <button type="button" onClick={onSignOut} className="vani-btn vani-btn--secondary">
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3 text-left">
                {authMode === 'register' && (
                  <div>
                    <label htmlFor="onb-name" className="mb-1 block text-xs font-semibold text-vani-inkSoft">
                      Your Name
                    </label>
                    <input
                      id="onb-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Harsh Khamkar"
                      className="w-full rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-4 py-2.5 text-sm text-vani-ink"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="onb-email" className="mb-1 block text-xs font-semibold text-vani-inkSoft">
                    E-mail
                  </label>
                  <input
                    id="onb-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-4 py-2.5 text-sm text-vani-ink"
                  />
                </div>

                <div>
                  <label htmlFor="onb-pass" className="mb-1 block text-xs font-semibold text-vani-inkSoft">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="onb-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8+ characters"
                      className="w-full rounded-full border border-[var(--vani-border-strong)] bg-vani-surface px-4 py-2.5 pr-11 text-sm text-vani-ink"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-vani-inkMuted hover:text-vani-ink"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div className="vani-alert-error text-xs" role="alert">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#1E1915] py-3 text-sm font-semibold text-[#FAF6EE] shadow-md transition hover:opacity-90 disabled:opacity-50 dark:bg-[#F6F0E6] dark:text-[#171411]"
                >
                  {submitting ? 'Syncing…' : authMode === 'login' ? 'Log in' : 'Create Free Profile'}
                </button>

                <p className="pt-1 text-center text-xs text-vani-inkSoft">
                  {authMode === 'login' ? 'New to Vani? ' : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => setAuthMode((m) => (m === 'login' ? 'register' : 'login'))}
                    className="font-bold text-vani-terracotta underline"
                  >
                    {authMode === 'login' ? 'Sign up' : 'Log in'}
                  </button>
                </p>
              </form>
            )}

            {/* Video 1 Signature Fanned Persona Card Deck */}
            <div className="pt-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-vani-inkMuted">
                Active Persona Deck · {selectedDeckCard}
              </div>
              <div className="flex items-end justify-center gap-1 pt-2">
                {FANNED_PERSONA_DECK.map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setSelectedDeckCard(`${card.label}: ${card.sample}`)}
                    className="vani-card-fan-item w-20 rounded-2xl border border-black/10 p-2.5 text-left shadow-md"
                    style={{
                      background: card.color,
                      color: card.ink,
                      transform: `rotate(${card.rot})`,
                    }}
                  >
                    <div className="text-[11px] font-bold leading-tight">{card.label}</div>
                    <div className="mt-1 text-[9px] leading-snug opacity-80">{card.sample}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
