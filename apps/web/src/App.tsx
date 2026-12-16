import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  COMMUNICATION_CONTEXTS,
  GENERATION_MODES,
  SAY_IT_BETTER_OUTCOMES,
  STYLE_PREFERENCES,
  SUPPORTED_LANGUAGES,
  type AuthSession,
  type CommunicationContext,
  type GenerationMode,
  type LocalSuggestResponse,
  type SayItBetterOutcome,
  type SitePermission,
  type StylePreference,
  type TransformResponse,
  type UserPreferences,
  type WritingAction,
} from '../../../packages/shared-types/index';
import { suggestActionForText } from '../../../packages/editor-adapters/index';
import { VaniApiError, VaniClient } from '../../../packages/sdk-client/index';
import { ClickSpark } from './components/reactbits/ClickSpark';
import { Dock } from './components/reactbits/Dock';
import { ShinyText } from './components/reactbits/ShinyText';
import { SplitText } from './components/reactbits/SplitText';
import { SpotlightCard } from './components/reactbits/SpotlightCard';
import { SocialBridgeView } from './components/SocialBridgeView';
import { DesignSystemReactView } from './components/DesignSystemReactView';
import { MobileWhatsAppCompanion } from './components/MobileWhatsAppCompanion';
import { LiveDemoPhoneApp } from './components/LiveDemoPhoneApp';

const API_URL = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_KEY = 'vani_auth_token';

const DEFAULT_PREFS: UserPreferences = {
  thinking_language: 'hi-Latn',
  default_output_language: 'en-IN',
  additional_languages: ['hi', 'mr', 'es'],
  regional_variety: 'en-IN',
  preserve_mixed_language: true,
  theme: 'light',
  tone_preference: 'balanced',
  preferred_shortcut: 'Alt+Shift+Space',
  style_opt_in: false,
  style_notes: '',
  context_rules: [
    { context: 'professor', output_language: 'en-IN' },
    { context: 'recruiter', output_language: 'en-IN' },
    { context: 'family', output_language: 'hi' },
    { context: 'friend', output_language: 'hi-Latn' },
  ],
};

type TabKey = 'demo' | 'studio' | 'mobile' | 'bridge' | 'languages' | 'privacy' | 'design' | 'account';

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {
    resultIndex: number;
    results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const sharedTextParam = (urlParams.get('share_text') || urlParams.get('text') || '').trim();
  const initialModeMobile = urlParams.get('mode') === 'whatsapp' || Boolean(sharedTextParam);
  const initialTabParam = urlParams.get('tab') as TabKey | null;

  const [tab, setTab] = useState<TabKey>(
    initialModeMobile ? 'mobile' : initialTabParam && initialTabParam !== 'demo' ? initialTabParam : 'demo'
  );
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [sessionUser, setSessionUser] = useState<AuthSession['user'] | null>(null);
  const [engineInfo, setEngineInfo] = useState<string>('Checking engine…');

  const client = useMemo(
    () =>
      new VaniClient({
        baseUrl: API_URL,
        getToken: () => token,
      }),
    [token]
  );

  // Studio sandbox state
  const [draft, setDraft] = useState(
    sharedTextParam ||
      'Sir kal assignment submit nahi kar paunga because thoda pending work hai and mujhe viral fever bhi tha.'
  );
  const [action, setAction] = useState<WritingAction>('say_it_better');
  const [outcome, setOutcome] = useState<SayItBetterOutcome>('more_polite');
  const [context, setContext] = useState<CommunicationContext>('professor');
  const [targetLang, setTargetLang] = useState('auto');
  const [generationMode, setGenerationMode] = useState<GenerationMode>('standard');
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [localSuggest, setLocalSuggest] = useState<LocalSuggestResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<TransformResponse | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [showAllVariants, setShowAllVariants] = useState(false);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [showMoreEmotions, setShowMoreEmotions] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN' | 'mr-IN' | 'gu-IN'>('hi-IN');
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecInstance | null>(null);
  const latestTranscriptRef = useRef<string>('');

  const smartHint = useMemo(() => suggestActionForText(draft, false), [draft]);

  // Preferences & Privacy state
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [sites, setSites] = useState<SitePermission[]>([
    { domain: 'hdfcbank.com', status: 'blocked', is_default_sensitive: true },
    { domain: 'chase.com', status: 'blocked', is_default_sensitive: true },
    { domain: 'mail.google.com', status: 'allowed', is_default_sensitive: false },
  ]);
  const [newDomain, setNewDomain] = useState('');
  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    window.postMessage(
      {
        type: 'VANI_BRIDGE_SYNC',
        apiBaseUrl: window.location.origin.includes('localhost')
          ? 'http://127.0.0.1:8000'
          : window.location.origin,
        authToken: token,
        preferences: prefs,
      },
      window.location.origin
    );
  }, [token, prefs]);

  useEffect(() => {
    if (!token) return;
    client
      .getPreferences()
      .then((loaded) => {
        setPrefs(loaded);
        if (loaded.theme === 'dark' || loaded.theme === 'light') {
          setTheme(loaded.theme);
        }
      })
      .catch(() => {});
    client
      .listSitePermissions()
      .then((res) => setSites(res.sites))
      .catch(() => {});
  }, [client, token]);

  useEffect(() => {
    fetch(`${API_URL}/v1/health`)
      .then((r) => r.json())
      .then((d: { provider?: string }) => {
        if (!d?.provider || d.provider === 'mock') {
          setEngineInfo('Offline Linguistic Engine (configure GEMINI/GROQ key on server for full generative AI)');
        } else {
          setEngineInfo(`Live Neural Engine: ${d.provider}`);
        }
      })
      .catch(() => setEngineInfo('API unreachable'));
  }, []);

  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 6) {
      setLocalSuggest(null);
      return;
    }
    const timer = window.setTimeout(() => {
      client
        .suggestLocal({
          text: trimmed,
          context,
          target_language: targetLang === 'auto' ? prefs.default_output_language : targetLang,
          generation_mode: generationMode,
        })
        .then(setLocalSuggest)
        .catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [client, draft, context, targetLang, generationMode, prefs.default_output_language]);

  async function runTransform(
    overrideAction?: WritingAction,
    overrideOutcome?: SayItBetterOutcome,
    overrideText?: string
  ) {
    const sourceText = (overrideText ?? draft).trim();
    if (!sourceText) return;
    setLoading(true);
    setStreamPreview('');
    setApiError(null);
    setStatusBanner(null);
    const activeAction = overrideAction ?? action;
    const activeOutcome = overrideOutcome ?? outcome;
    try {
      const response = await client.transformStream(
        {
          text: sourceText,
          action: activeAction,
          outcome: activeOutcome,
          context,
          target_language: targetLang === 'auto' ? prefs.default_output_language : targetLang,
          thinking_language: prefs.thinking_language,
          regional_variety: prefs.regional_variety,
          preserve_mixed_language: prefs.preserve_mixed_language,
          style_preference: prefs.tone_preference,
          generation_mode: generationMode,
          custom_instruction: customNote.trim() || null,
          variant_count: 5,
          client_platform: 'web_dashboard',
        },
        {
          onMeta: setLocalSuggest,
          onChunk: (partial) => setStreamPreview(partial),
        }
      );
      setResult(response);
      setSelectedVariantIdx(0);
    } catch (err) {
      if (err instanceof VaniApiError && err.code === 'CANCELLED') return;
      setApiError(err instanceof VaniApiError ? err.message : 'Unable to reach writing service.');
    } finally {
      setStreamPreview('');
      setLoading(false);
    }
  }

  function stopVoiceDictation() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped state
    }
    recognitionRef.current = null;
    setListening(false);
  }

  function startVoiceDictation() {
    if (listening) {
      stopVoiceDictation();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote(
        'Voice input needs Chrome, Edge, or Android Chrome over HTTPS. You can type rough speech below and click Voice Polish.'
      );
      return;
    }

    latestTranscriptRef.current = '';
    setVoiceNote(`Listening (${voiceLang})… speak naturally, then tap Stop Mic.`);
    setListening(true);

    const rec = new SpeechRec();
    recognitionRef.current = rec;
    rec.lang = voiceLang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let combined = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        combined += ev.results[i]?.[0]?.transcript || '';
        combined += ' ';
      }
      const cleanSpoken = combined.trim();
      if (cleanSpoken) {
        latestTranscriptRef.current = cleanSpoken;
        setDraft(cleanSpoken);
        setVoiceNote(`Heard: "${cleanSpoken}"`);
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error || 'unknown';
      const messages: Record<string, string> = {
        'not-allowed': 'Microphone blocked by browser—click the lock icon beside the URL, allow Microphone, and retry.',
        'no-speech': 'No speech heard—check mic volume and speak closer to your microphone.',
        'audio-capture': 'No working microphone device was detected.',
        network: 'Speech recognition needs an active connection in Chrome/Edge.',
        'language-not-supported': `Voice locale ${voiceLang} is unavailable—try English (en-IN) or Hindi (hi-IN).`,
        aborted: 'Stopped listening.',
      };
      setVoiceNote(messages[code] || `Microphone error (${code}).`);
      setListening(false);
      recognitionRef.current = null;
    };

    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      const finalSpoken = latestTranscriptRef.current.trim();
      if (finalSpoken) {
        setAction('voice_polish');
        void runTransform('voice_polish', outcome, finalSpoken);
      }
    };

    try {
      rec.start();
    } catch {
      setListening(false);
      setVoiceNote('Could not start microphone—ensure no other tab is locking the mic.');
    }
  }

  function speakOutput(textToSpeak: string) {
    if (!('speechSynthesis' in window) || !textToSpeak.trim()) {
      setStatusBanner('Voice playback is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.lang = targetLang.startsWith('hi') ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
    setStatusBanner('Speaking suggestion aloud…');
  }

  const allOptions = useMemo(() => {
    if (!result) return [];
    return [result.primary, ...result.alternatives];
  }, [result]);

  const currentOption = allOptions[selectedVariantIdx] ?? result?.primary;

  function applySuggestion() {
    if (!currentOption) return;
    setUndoStack((prev) => [...prev, draft]);
    setDraft(currentOption.text);
    setStatusBanner('Replaced in draft. Click Go Back (Undo) anytime.');
  }

  function undoDraft() {
    if (!undoStack.length) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setDraft(previous);
    setStatusBanner('Restored previous draft.');
  }

  async function savePreferences(nextPrefs: UserPreferences) {
    setPrefs(nextPrefs);
    setPrefsMsg(null);
    if (!token) {
      setPrefsMsg('Saved locally for this session (sign in to sync across devices).');
      return;
    }
    try {
      const saved = await client.updatePreferences(nextPrefs);
      setPrefs(saved);
      setPrefsMsg('Preferences saved securely.');
    } catch (err) {
      setPrefsMsg(err instanceof VaniApiError ? err.message : 'Could not save preferences.');
    }
  }

  async function toggleSite(domain: string, nextStatus: 'allowed' | 'blocked') {
    setSites((prev) => {
      const exists = prev.some((s) => s.domain === domain);
      if (exists) return prev.map((s) => (s.domain === domain ? { ...s, status: nextStatus } : s));
      return [...prev, { domain, status: nextStatus, is_default_sensitive: false }];
    });
    if (token) {
      await client.setSitePermission(domain, nextStatus).catch(() => {});
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    try {
      const session =
        authMode === 'register'
          ? await client.register(email, password, displayName)
          : await client.login(email, password);
      localStorage.setItem(TOKEN_KEY, session.access_token);
      setToken(session.access_token);
      setSessionUser(session.user);
      setTab('languages');
    } catch (err) {
      setAuthError(err instanceof VaniApiError ? err.message : 'Authentication failed.');
    }
  }

  async function handleDeleteAllData() {
    if (token) {
      await client.deleteUserData().catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setSessionUser(null);
    setPrefs(DEFAULT_PREFS);
    setPrefsMsg('All saved preferences and account records deleted.');
  }

  return (
    <ClickSpark
      sparkColor={theme === 'dark' ? '#EE7B5A' : '#B34222'}
      className={`vani-root min-h-screen bg-vani-canvas text-vani-ink ${generationMode === 'elder_friendly' ? 'vani-elder' : ''}`}
    >
      <header className="sticky top-0 z-30 border-b border-[var(--vani-border)] bg-[var(--vani-bg-surface)] px-6 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-editorial text-xl font-medium tracking-tight">Vani Studio</span>
            <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
              <ShinyText text="Think & Express" />
            </span>
          </div>

          <nav className="flex flex-wrap gap-1.5" aria-label="Dashboard sections">
            {(
              [
                ['demo', 'Live Demo App'],
                ['studio', 'Writing Studio'],
                ['mobile', 'Phone & WhatsApp'],
                ['bridge', 'Two-Way Bridge'],
                ['languages', 'Languages & Voice'],
                ['privacy', 'Privacy & Sites'],
                ['design', 'Design & UI'],
                ['account', token ? 'Account' : 'Sign In'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`vani-chip ${tab === key ? 'is-active' : ''}`}
                aria-pressed={tab === key}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="vani-btn vani-btn--secondary"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? 'Warm Dark' : 'Warm Paper'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {tab === 'demo' && (
          <LiveDemoPhoneApp client={client} prefs={prefs} onOpenStudio={() => setTab('studio')} />
        )}

        {tab === 'studio' && (
          <section className="space-y-6" aria-label="Writing Studio">
            <div>
              <h1 className="font-editorial text-3xl font-normal">
                <SplitText text="Think in your language." accentSuffix="Say it naturally." />
              </h1>
              <p className="mt-1 text-sm text-vani-inkSoft">
                Type a rough Hinglish, regional, or English thought below and test how Vani adapts it for any relationship.{' '}
                <span className="font-semibold text-vani-terracotta">({engineInfo})</span>
              </p>
            </div>

            <SpotlightCard className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--vani-border)] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="ctx-select" className="text-sm font-semibold text-vani-inkSoft">
                    Writing to:
                  </label>
                  <select
                    id="ctx-select"
                    value={context}
                    onChange={(e) => setContext(e.target.value as CommunicationContext)}
                    className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm font-medium text-vani-ink"
                  >
                    {COMMUNICATION_CONTEXTS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="target-lang" className="text-sm font-semibold text-vani-inkSoft">
                    Output:
                  </label>
                  <select
                    id="target-lang"
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm font-medium text-vani-ink"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="gen-mode" className="text-sm font-semibold text-vani-inkSoft">
                    Mode:
                  </label>
                  <select
                    id="gen-mode"
                    value={generationMode}
                    onChange={(e) => setGenerationMode(e.target.value as GenerationMode)}
                    className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm font-medium text-vani-ink"
                  >
                    {GENERATION_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {localSuggest && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-vani-inkSoft">
                  <span className="font-semibold text-vani-sage">
                    Live Detect: {localSuggest.detected_language} ({localSuggest.latency_ms}ms) · Route: {localSuggest.complexity_tier}
                  </span>
                  {localSuggest.recommended_contexts.slice(0, 3).map((recCtx) => (
                    <button
                      key={recCtx}
                      type="button"
                      onClick={() => setContext(recCtx)}
                      className={`vani-chip ${context === recCtx ? 'is-active' : ''}`}
                      style={{ minHeight: '26px', padding: '2px 10px', fontSize: '11px' }}
                    >
                      Try: {recCtx.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              )}

              <label htmlFor="studio-draft" className="sr-only">
                Your message draft
              </label>
              <textarea
                id="studio-draft"
                rows={4}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type in Hindi, Hinglish, Marathi, rough English, or short fragments..."
                className="w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-4 text-base text-vani-ink"
              />

              <div className="mt-3">
                <Dock
                  ariaLabel="Writing actions"
                  items={[
                    {
                      id: 'say_it_better',
                      label: loading && action === 'say_it_better' ? 'Refining…' : 'Say It Better',
                      active: action === 'say_it_better',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('say_it_better');
                        runTransform('say_it_better', outcome);
                      },
                    },
                    {
                      id: 'intent_mode',
                      label: 'Turn Idea into Message',
                      badge: '5x',
                      active: action === 'intent_mode',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('intent_mode');
                        runTransform('intent_mode');
                      },
                    },
                    {
                      id: 'fix_grammar',
                      label: 'Fix (Keep Voice)',
                      active: action === 'fix_grammar',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('fix_grammar');
                        runTransform('fix_grammar');
                      },
                    },
                    {
                      id: 'translate',
                      label: 'Translate',
                      active: action === 'translate',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('translate');
                        runTransform('translate');
                      },
                    },
                    {
                      id: 'explain',
                      label: 'Explain',
                      active: action === 'explain',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('explain');
                        runTransform('explain');
                      },
                    },
                    {
                      id: 'voice_polish',
                      label: listening ? 'Stop Mic & Polish' : 'Start Mic (Voice)',
                      badge: 'Mic',
                      active: listening,
                      disabled: loading,
                      onClick: startVoiceDictation,
                    },
                    {
                      id: 'polish_spoken_draft',
                      label: 'Clean Spoken Note',
                      active: action === 'voice_polish',
                      disabled: loading || !draft.trim(),
                      onClick: () => {
                        setAction('voice_polish');
                        runTransform('voice_polish', outcome);
                      },
                    },
                  ]}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-vaniMd border border-[var(--vani-border)] bg-[var(--vani-bg-subtle)] px-3 py-2 text-xs">
                <span>
                  <strong className="text-vani-terracotta">Smart Suggestion:</strong> {smartHint.label}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={loading || !draft.trim()}
                    onClick={() => {
                      const nextOutcome = smartHint.outcome ?? outcome;
                      setAction(smartHint.action);
                      if (smartHint.outcome) setOutcome(smartHint.outcome);
                      runTransform(smartHint.action, nextOutcome);
                    }}
                    className="vani-btn vani-btn--confirm"
                    style={{ minHeight: '30px', padding: '4px 10px', fontSize: '12px' }}
                  >
                    Apply Suggestion
                  </button>
                  <select
                    aria-label="Voice input language"
                    value={voiceLang}
                    onChange={(e) => setVoiceLang(e.target.value as 'hi-IN' | 'en-IN' | 'mr-IN' | 'gu-IN')}
                    className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-2 py-1 text-xs"
                  >
                    <option value="hi-IN">Mic: Hindi/Hinglish</option>
                    <option value="en-IN">Mic: English (IN)</option>
                    <option value="mr-IN">Mic: Marathi</option>
                    <option value="gu-IN">Mic: Gujarati</option>
                  </select>
                  <button
                    type="button"
                    onClick={startVoiceDictation}
                    className={`vani-btn ${listening ? 'vani-btn--primary' : 'vani-btn--secondary'}`}
                    style={{ minHeight: '30px', padding: '4px 10px', fontSize: '12px' }}
                  >
                    {listening ? 'Stop Mic' : 'Speak (Mic)'}
                  </button>
                </div>
              </div>
              {voiceNote && <p className="mt-2 text-xs font-medium text-vani-inkSoft">{voiceNote}</p>}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-vani-inkMuted">Outcome &amp; Emotion:</span>
                {SAY_IT_BETTER_OUTCOMES.filter((o) => showMoreEmotions || o.tier === 'primary').map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={outcome === o.id}
                    onClick={() => {
                      setOutcome(o.id);
                      setAction('say_it_better');
                      runTransform('say_it_better', o.id);
                    }}
                    className={`vani-chip ${outcome === o.id ? 'is-active' : ''}`}
                  >
                    {o.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowMoreEmotions((v) => !v)}
                  className="vani-btn vani-btn--secondary"
                  style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px' }}
                >
                  {showMoreEmotions ? 'Fewer' : '+ Emotions (Diplomatic, Assertive…)'}
                </button>
              </div>

              <div className="mt-3">
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Optional custom note (e.g. mention I can join after 4 PM)"
                  aria-label="Optional custom instruction"
                  className="w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas px-3 py-2 text-sm text-vani-ink"
                />
              </div>
            </SpotlightCard>

            {apiError && (
              <div className="vani-alert-error" role="alert">
                <span>{apiError}</span>
                <button type="button" className="vani-btn vani-btn--secondary" onClick={() => runTransform()}>
                  Try Again
                </button>
              </div>
            )}

            {loading && (
              <div className="vani-card" aria-busy="true" aria-live="polite">
                <div className="vani-card-header">
                  <span className="vani-card-kicker">{streamPreview ? 'Streaming suggestion…' : 'Refining your words…'}</span>
                </div>
                <div className="vani-card-body">
                  {streamPreview ? (
                    <div className="vani-suggested-text">{streamPreview}</div>
                  ) : (
                    <>
                      <div className="vani-skeleton w-11/12" />
                      <div className="vani-skeleton w-3/4" />
                    </>
                  )}
                </div>
              </div>
            )}

            {!loading && result && currentOption && (
              <article className="vani-card" style={{ maxWidth: '100%' }} aria-live="polite">
                <div className="vani-card-header">
                  <span className="vani-card-kicker">
                    Detected: {result.detected_language} → {result.target_language} · {result.context}
                  </span>
                  <span className="text-xs text-vani-inkMuted">
                    {result.provider} · {result.route_tier || 'fast'} · {result.latency_ms}ms
                    {result.cache_hit ? ' · cache hit' : ''}
                    {result.semantic_preserved === false ? ' · review numbers/facts' : ''}
                  </span>
                </div>

                {allOptions.length > 1 && (
                  <div className="vani-card-strip items-center">
                    {allOptions
                      .slice(0, showAllVariants ? allOptions.length : 3)
                      .map((opt, idx) => (
                        <button
                          key={`${opt.label}-${idx}`}
                          type="button"
                          aria-pressed={selectedVariantIdx === idx}
                          onClick={() => setSelectedVariantIdx(idx)}
                          className={`vani-chip ${selectedVariantIdx === idx ? 'is-active' : ''}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    {!showAllVariants && allOptions.length > 3 && (
                      <button
                        type="button"
                        className="vani-btn vani-btn--secondary"
                        onClick={() => setShowAllVariants(true)}
                      >
                        + Show {allOptions.length - 3} more
                      </button>
                    )}
                  </div>
                )}

                <div className="vani-card-body">
                  <div className="vani-original-text">{draft}</div>
                  <div className="vani-suggested-text">{currentOption.text}</div>
                  {currentOption.reassurance_note && (
                    <div className="vani-reassurance">✓ {currentOption.reassurance_note}</div>
                  )}
                  {result.explanation && (
                    <p className="text-sm text-vani-inkSoft">{result.explanation}</p>
                  )}
                </div>

                <div className="vani-card-footer">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="vani-btn vani-btn--confirm" onClick={applySuggestion}>
                      Use This
                    </button>
                    <button
                      type="button"
                      className="vani-btn vani-btn--secondary"
                      onClick={() => {
                        navigator.clipboard?.writeText(currentOption.text);
                        setStatusBanner('Copied to clipboard.');
                      }}
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      className="vani-btn vani-btn--secondary"
                      onClick={() => speakOutput(currentOption.text)}
                    >
                      Listen (Speak)
                    </button>
                    <button
                      type="button"
                      className="vani-btn vani-btn--secondary"
                      disabled={undoStack.length === 0}
                      onClick={undoDraft}
                    >
                      Go Back (Undo)
                    </button>
                  </div>
                  {statusBanner && <span className="text-sm font-semibold text-vani-sage">{statusBanner}</span>}
                </div>
              </article>
            )}
          </section>
        )}

        {tab === 'mobile' && (
          <MobileWhatsAppCompanion client={client} prefs={prefs} initialText={sharedTextParam} />
        )}

        {tab === 'bridge' && (
          <SocialBridgeView client={client} prefs={prefs} token={token} />
        )}

        {tab === 'languages' && (
          <section className="grid gap-6 md:grid-cols-[1fr_1.3fr]" aria-label="Language Preferences">
            <aside className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
              <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase text-vani-terracotta">
                Live Voice Profile
              </span>
              <blockquote className="my-4 border-l-4 border-[var(--vani-accent-primary)] pl-4 font-editorial text-xl">
                "Thinking naturally in <strong>{prefs.thinking_language}</strong> and expressing in{' '}
                <strong>{prefs.default_output_language}</strong>."
              </blockquote>
              <p className="text-sm text-vani-inkSoft">
                We never assume English as your default. Choose your thinking language and per-relationship outputs on the right.
              </p>
              {prefsMsg && <p className="mt-4 text-sm font-semibold text-vani-sage">{prefsMsg}</p>}
            </aside>

            <div className="divide-y divide-[var(--vani-border)] rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface px-6">
              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Thinking language</div>
                  <div className="text-xs text-vani-inkMuted">Language you naturally compose ideas in</div>
                </div>
                <select
                  aria-label="Thinking language"
                  value={prefs.thinking_language}
                  onChange={(e) => savePreferences({ ...prefs, thinking_language: e.target.value })}
                  className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm"
                >
                  {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'auto').map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Default output language</div>
                  <div className="text-xs text-vani-inkMuted">Explicitly selected by you</div>
                </div>
                <select
                  aria-label="Default output language"
                  value={prefs.default_output_language}
                  onChange={(e) => savePreferences({ ...prefs, default_output_language: e.target.value })}
                  className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm"
                >
                  {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'auto').map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Regional variety</div>
                  <div className="text-xs text-vani-inkMuted">Spelling &amp; idiom preference</div>
                </div>
                <select
                  aria-label="Regional variety"
                  value={prefs.regional_variety}
                  onChange={(e) => savePreferences({ ...prefs, regional_variety: e.target.value })}
                  className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm"
                >
                  <option value="en-IN">English (Indian)</option>
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="es-419">Spanish (Latin America)</option>
                  <option value="pt-BR">Portuguese (Brazil)</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Personal writing style</div>
                  <div className="text-xs text-vani-inkMuted">Synced across Web, Extension, Desktop &amp; Mobile Keyboards</div>
                </div>
                <select
                  aria-label="Personal writing style"
                  value={prefs.tone_preference}
                  onChange={(e) => savePreferences({ ...prefs, tone_preference: e.target.value as StylePreference })}
                  className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm"
                >
                  {STYLE_PREFERENCES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Global shortcut</div>
                  <div className="text-xs text-vani-inkMuted">Synced for browser extension &amp; desktop overlay</div>
                </div>
                <select
                  aria-label="Global shortcut"
                  value={prefs.preferred_shortcut}
                  onChange={(e) => savePreferences({ ...prefs, preferred_shortcut: e.target.value })}
                  className="rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-1.5 text-sm"
                >
                  <option value="Alt+Shift+Space">Alt + Shift + Space</option>
                  <option value="Ctrl+Shift+Space">Ctrl + Shift + Space</option>
                  <option value="Ctrl+Alt+V">Ctrl + Alt + V</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold">Preserve mixed-language writing</div>
                  <div className="text-xs text-vani-inkMuted">Keep Hinglish intact for Friends &amp; Family</div>
                </div>
                <label className="vani-switch" aria-label="Preserve mixed-language writing">
                  <input
                    type="checkbox"
                    checked={prefs.preserve_mixed_language}
                    onChange={(e) => savePreferences({ ...prefs, preserve_mixed_language: e.target.checked })}
                  />
                  <span className="vani-switch-track" />
                </label>
              </div>
            </div>
          </section>
        )}

        {tab === 'privacy' && (
          <section className="space-y-6" aria-label="Privacy and Site Permissions">
            <div className="rounded-vaniLg border border-[var(--vani-border)] bg-[var(--vani-accent-confirm-soft)] p-6 text-[var(--vani-accent-confirm-soft-fg)]">
              <h2 className="font-editorial text-2xl font-normal">Plain-Language Privacy Promise</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                <li>We only process text when you explicitly click an action or press your shortcut.</li>
                <li>Zero background keystroke tracking. Your drafts are never stored in our database.</li>
                <li>Banking, payment, and password fields are blocked by default.</li>
                <li>Style preferences are saved only if you opt in below, and you can delete everything in one click.</li>
              </ul>
            </div>

            <div className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--vani-border)] pb-4">
                <div>
                  <h3 className="font-semibold">Opt-in style memory</h3>
                  <p className="text-xs text-vani-inkMuted">Store personal phrasing notes only when enabled</p>
                </div>
                <label className="vani-switch" aria-label="Opt-in style memory">
                  <input
                    type="checkbox"
                    checked={prefs.style_opt_in}
                    onChange={(e) => savePreferences({ ...prefs, style_opt_in: e.target.checked })}
                  />
                  <span className="vani-switch-track" />
                </label>
              </div>

              <div className="mt-5">
                <h3 className="font-semibold">Per-Website Permission Controls</h3>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="Add domain (e.g. docs.google.com)"
                    aria-label="Add website domain"
                    className="flex-1 rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    className="vani-btn vani-btn--secondary"
                    onClick={() => {
                      if (newDomain.trim()) {
                        toggleSite(newDomain.trim().toLowerCase(), 'blocked');
                        setNewDomain('');
                      }
                    }}
                  >
                    Block Site
                  </button>
                </div>

                <div className="mt-4 divide-y divide-[var(--vani-border)]">
                  {sites.map((s) => (
                    <div key={s.domain} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <span className="font-semibold">{s.domain}</span>
                        {s.is_default_sensitive && (
                          <span className="ml-2 rounded-full bg-[var(--vani-accent-primary-soft)] px-2 py-0.5 text-xs font-semibold text-vani-terracotta">
                            Sensitive default
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="vani-btn vani-btn--secondary"
                        onClick={() => toggleSite(s.domain, s.status === 'blocked' ? 'allowed' : 'blocked')}
                      >
                        {s.status === 'blocked' ? 'Blocked (Unblock)' : 'Allowed (Block)'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--vani-border)] pt-4">
                <span className="text-sm text-vani-inkSoft">Erase all saved preferences and account records permanently.</span>
                <button type="button" className="vani-btn vani-btn--primary" onClick={handleDeleteAllData}>
                  Delete My Saved Data
                </button>
              </div>
              {prefsMsg && <p className="mt-2 text-sm font-semibold text-vani-sage">{prefsMsg}</p>}
            </div>
          </section>
        )}

        {tab === 'design' && <DesignSystemReactView />}

        {tab === 'account' && (
          <section className="mx-auto max-w-md rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
            {token ? (
              <div className="space-y-4">
                <h2 className="font-editorial text-2xl font-normal">Signed in</h2>
                <p className="text-sm text-vani-inkSoft">
                  {sessionUser ? `${sessionUser.display_name} (${sessionUser.email})` : 'Active synced session'}
                </p>
                <button
                  type="button"
                  className="vani-btn vani-btn--secondary"
                  onClick={() => {
                    localStorage.removeItem(TOKEN_KEY);
                    setToken(null);
                    setSessionUser(null);
                  }}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-2xl font-normal">
                    {authMode === 'register' ? 'Create Account' : 'Sign In'}
                  </h2>
                  <button
                    type="button"
                    className="text-sm font-semibold text-vani-terracotta underline"
                    onClick={() => setAuthMode((m) => (m === 'register' ? 'login' : 'register'))}
                  >
                    {authMode === 'register' ? 'Already have an account?' : 'Create new account'}
                  </button>
                </div>
                {authMode === 'register' && (
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Your name"
                    className="w-full rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-2 text-sm"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="w-full rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (8+ characters)"
                  aria-label="Password"
                  className="w-full rounded-vaniMd border border-[var(--vani-border-strong)] bg-vani-canvas px-3 py-2 text-sm"
                />
                {authError && (
                  <div className="vani-alert-error" role="alert">
                    {authError}
                  </div>
                )}
                <button type="submit" className="vani-btn vani-btn--confirm w-full">
                  {authMode === 'register' ? 'Create Account' : 'Sign In'}
                </button>
              </form>
            )}
          </section>
        )}
      </main>
    </ClickSpark>
  );
}
