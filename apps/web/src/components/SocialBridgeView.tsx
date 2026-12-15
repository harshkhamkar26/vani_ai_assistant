import React, { useEffect, useState } from 'react';
import type {
  BridgeChannel,
  BridgeWebhookResponse,
  UserPreferences,
} from '../../../../packages/shared-types/index';
import { VaniApiError, VaniClient } from '../../../../packages/sdk-client/index';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { Dock } from './reactbits/Dock';
import { ShinyText } from './reactbits/ShinyText';

interface SocialBridgeViewProps {
  client: VaniClient;
  prefs: UserPreferences;
  token: string | null;
}

const CHANNEL_PRESETS: ReadonlyArray<{
  id: BridgeChannel;
  label: string;
  sender: string;
  incoming: string;
  draft: string;
}> = [
  {
    id: 'whatsapp_business',
    label: 'WhatsApp',
    sender: 'Client · Rohan',
    incoming: 'Can we push the release to Friday evening?',
    draft: 'friday tight hoga monday safe launch rahega, chaho toh friday ko partial preview de dunga',
  },
  {
    id: 'gmail',
    label: 'Gmail',
    sender: 'Prof. Mehta',
    incoming: 'Please confirm if your team is submitting the capstone report tomorrow.',
    draft: 'sir kal submit nahi kar paunga viral fever tha two more days chahiye',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    sender: 'Hiring Recruiter',
    incoming: 'Thanks for connecting! Feel free to share your portfolio and availability.',
    draft: 'mam internship ke liye apply kiya tha resume review kar sakte ho kya free on thursday',
  },
  {
    id: 'x',
    label: 'X / Social',
    sender: '@dev_community',
    incoming: 'What stops people from writing emails clearly in a second language?',
    draft: 'switching to chatgpt breaks flow, think in your own language and refine inside the box',
  },
  {
    id: 'slack',
    label: 'Slack',
    sender: '#product-team',
    incoming: 'Hey, are the design tokens ready for review before standup?',
    draft: 'almost done bas dark theme check karna baaki hai 2pm tak share karunga',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    sender: 'Society Group',
    incoming: 'Kulkarni ji, Sunday water tank cleaning ka English notice bhej do.',
    draft: 'water tank cleaning sunday morning 9am all flat members cooperate please',
  },
];

export function SocialBridgeView({ client, prefs, token }: SocialBridgeViewProps) {
  const [channel, setChannel] = useState<BridgeChannel>('whatsapp_business');
  const [senderName, setSenderName] = useState(CHANNEL_PRESETS[0].sender);
  const [incomingMsg, setIncomingMsg] = useState(CHANNEL_PRESETS[0].incoming);
  const [draftIntent, setDraftIntent] = useState(CHANNEL_PRESETS[0].draft);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bridgeRes, setBridgeRes] = useState<BridgeWebhookResponse | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [syncStatus, setSyncStatus] = useState<string>('Ready to connect to Chrome Extension on active social tabs.');
  const [copyNote, setCopyNote] = useState<string | null>(null);

  useEffect(() => {
    function onWindowMsg(e: MessageEvent) {
      if (e.source !== window || !e.data || e.data.type !== 'VANI_BRIDGE_ACK') return;
      setSyncStatus('Connected! Extension received live token, languages, and site blocklist.');
    }
    window.addEventListener('message', onWindowMsg);
    return () => window.removeEventListener('message', onWindowMsg);
  }, []);

  function selectChannel(next: BridgeChannel) {
    const preset = CHANNEL_PRESETS.find((c) => c.id === next) ?? CHANNEL_PRESETS[0];
    setChannel(next);
    setSenderName(preset.sender);
    setIncomingMsg(preset.incoming);
    setDraftIntent(preset.draft);
    setBridgeRes(null);
    setErrorMsg(null);
    setCopyNote(null);
  }

  async function runBridgeReply() {
    setLoading(true);
    setErrorMsg(null);
    setCopyNote(null);
    try {
      const res = await client.bridgeReply({
        channel,
        sender_name: senderName,
        incoming_message: incomingMsg,
        draft_intent: draftIntent,
        target_language: prefs.default_output_language,
        preserve_mixed_language: prefs.preserve_mixed_language,
      });
      setBridgeRes(res);
      setSelectedIdx(0);
    } catch (err) {
      setErrorMsg(err instanceof VaniApiError ? err.message : 'Unable to reach two-way bridge.');
    } finally {
      setLoading(false);
    }
  }

  function pushSyncToExtension() {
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
    setSyncStatus(
      'Sync signal sent to Chrome Extension content bridge (install apps/extension/dist unpacked in Chrome to receive automatically).'
    );
  }

  const variants = bridgeRes
    ? [bridgeRes.transform.primary, ...bridgeRes.transform.alternatives]
    : [];
  const activeOption = variants[selectedIdx] ?? bridgeRes?.transform.primary;

  return (
    <section className="space-y-6" aria-label="Two-Way Social Bridge">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="rounded-full bg-[var(--vani-accent-primary-soft)] px-2.5 py-0.5 text-xs font-semibold uppercase text-vani-terracotta">
            Double-Way Path · <ShinyText text="In-Page + Webhook" />
          </span>
          <h2 className="mt-2 font-editorial text-2xl font-normal">
            Two-Way Social &amp; Messaging Bridge
          </h2>
          <p className="mt-1 text-sm text-vani-inkSoft">
            Incoming messages flow into Vani without copy-pasting, and human-approved replies route straight back to your social tab or compose link.
          </p>
        </div>

        <button type="button" className="vani-btn vani-btn--confirm" onClick={pushSyncToExtension}>
          Sync Settings to Extension
        </button>
      </div>

      <div className="rounded-vaniLg border border-[var(--vani-border)] bg-[var(--vani-accent-confirm-soft)] px-4 py-3 text-sm font-medium text-[var(--vani-accent-confirm-soft-fg)]">
        ✓ <strong>Extension Two-Way Link:</strong> {syncStatus}
      </div>

      <Dock
        ariaLabel="Select social or messaging channel"
        items={CHANNEL_PRESETS.map((c) => ({
          id: c.id,
          label: c.label,
          active: channel === c.id,
          onClick: () => selectChannel(c.id),
        }))}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <SpotlightCard className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="vani-label-caps">1. Incoming From {senderName}</span>
              <span className="text-xs font-semibold text-vani-terracotta">Auto-captured</span>
            </div>

            <div>
              <label htmlFor="bridge-incoming" className="sr-only">
                Incoming message
              </label>
              <textarea
                id="bridge-incoming"
                rows={3}
                value={incomingMsg}
                onChange={(e) => setIncomingMsg(e.target.value)}
                className="w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3 text-sm text-vani-ink"
              />
            </div>

            <div>
              <label htmlFor="bridge-draft" className="mb-1 block text-xs font-bold uppercase tracking-wider text-vani-inkMuted">
                2. Your Quick Thought (Any Language / Hinglish)
              </label>
              <textarea
                id="bridge-draft"
                rows={3}
                value={draftIntent}
                onChange={(e) => setDraftIntent(e.target.value)}
                className="w-full rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-3 text-base text-vani-ink"
              />
            </div>

            <button
              type="button"
              disabled={loading || !incomingMsg.trim()}
              onClick={runBridgeReply}
              className={`vani-btn vani-btn--primary w-full ${loading ? 'is-loading' : ''}`}
            >
              {loading ? 'Preparing Two-Way Reply…' : 'Draft Reply via Two-Way Bridge'}
            </button>
          </div>
        </SpotlightCard>

        <SpotlightCard className="rounded-vaniLg border border-[var(--vani-border)] bg-vani-surface p-6 shadow-[var(--vani-shadow-card)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="vani-label-caps">3. Send Back to {channel.replace('_', ' ')}</span>
              <span className="text-xs text-vani-inkMuted">Never auto-sends</span>
            </div>

            {errorMsg && (
              <div className="vani-alert-error" role="alert">
                <span>{errorMsg}</span>
              </div>
            )}

            {loading && (
              <div className="space-y-3 py-4" aria-busy="true">
                <div className="vani-skeleton w-11/12" />
                <div className="vani-skeleton w-3/4" />
              </div>
            )}

            {!loading && !bridgeRes && !errorMsg && (
              <p className="rounded-vaniMd border border-dashed border-[var(--vani-border-strong)] p-5 text-sm text-vani-inkSoft">
                Click <strong>Draft Reply via Two-Way Bridge</strong> to see how Vani converts incoming messages + your rough note into a ready-to-send return payload.
              </p>
            )}

            {!loading && bridgeRes && activeOption && (
              <div className="space-y-4">
                {variants.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {variants.map((opt, idx) => (
                      <button
                        key={`${opt.label}-${idx}`}
                        type="button"
                        aria-pressed={selectedIdx === idx}
                        onClick={() => setSelectedIdx(idx)}
                        className={`vani-chip ${selectedIdx === idx ? 'is-active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="vani-suggested-text rounded-vaniMd border border-[var(--vani-border)] bg-vani-canvas p-4">
                  {activeOption.text}
                </div>

                <p className="text-xs text-vani-inkSoft">{bridgeRes.return_path.summary}</p>

                <div className="flex flex-wrap items-center gap-2">
                  {bridgeRes.return_path.deep_link_url && (
                    <a
                      href={bridgeRes.return_path.deep_link_url}
                      target="_blank"
                      rel="noreferrer"
                      className="vani-btn vani-btn--confirm no-underline"
                    >
                      Open in App &amp; Send →
                    </a>
                  )}
                  <button
                    type="button"
                    className="vani-btn vani-btn--secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeOption.text);
                      setCopyNote('Copied to clipboard.');
                    }}
                  >
                    Copy Reply
                  </button>
                  {copyNote && <span className="text-xs font-semibold text-vani-sage">{copyNote}</span>}
                </div>
              </div>
            )}
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
