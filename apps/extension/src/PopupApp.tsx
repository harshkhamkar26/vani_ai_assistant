import React, { useEffect, useState } from 'react';
import { isDefaultSensitiveHost } from '../../../packages/editor-adapters/index';
import type { UserPreferences } from '../../../packages/shared-types/index';

const PROD_URL = 'https://vani-ai-companion.vercel.app';
const LOCAL_URL = 'http://127.0.0.1:8000';

export function PopupApp() {
  const [host, setHost] = useState<string>('');
  const [tabId, setTabId] = useState<number | null>(null);
  const [isSensitive, setIsSensitive] = useState(false);
  const [isAllowed, setIsAllowed] = useState(true);
  const [apiBaseUrl, setApiBaseUrl] = useState(PROD_URL);
  const [hasToken, setHasToken] = useState(false);
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
      setHost('demo.social.app');
      return;
    }
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs?.[0];
      setTabId(tab?.id ?? null);
      let hostname = '';
      try {
        hostname = tab?.url ? new URL(tab.url).hostname.toLowerCase() : '';
      } catch {
        hostname = '';
      }
      setHost(hostname);
      const sensitive = !hostname || isDefaultSensitiveHost(hostname);
      setIsSensitive(sensitive);

      chrome.storage.local.get(
        ['blockedSites', 'apiBaseUrl', 'authToken', 'preferences'],
        (res) => {
          const blocked: string[] = Array.isArray(res.blockedSites) ? res.blockedSites : [];
          if (!sensitive && hostname) {
            setIsAllowed(!blocked.includes(hostname));
          } else {
            setIsAllowed(false);
          }
          if (typeof res.apiBaseUrl === 'string' && res.apiBaseUrl) {
            setApiBaseUrl(res.apiBaseUrl);
          }
          setHasToken(Boolean(res.authToken));
          if (res.preferences) {
            setPrefs(res.preferences as UserPreferences);
          }
        }
      );
    });
  }, []);

  function toggleCurrentSite() {
    if (!host || isSensitive) return;
    const nextAllowed = !isAllowed;
    chrome.storage.local.get(['blockedSites'], (res) => {
      const blocked = new Set<string>(Array.isArray(res.blockedSites) ? res.blockedSites : []);
      if (nextAllowed) blocked.delete(host);
      else blocked.add(host);
      chrome.storage.local.set({ blockedSites: [...blocked] }, () => {
        setIsAllowed(nextAllowed);
        chrome.runtime.sendMessage({
          type: 'PUSH_SITE_PERMISSION',
          domain: host,
          status: nextAllowed ? 'allowed' : 'blocked',
        });
        setStatusNote(nextAllowed ? `Enabled on ${host}` : `Paused on ${host}`);
      });
    });
  }

  function switchEndpoint(nextUrl: string) {
    chrome.storage.local.set({ apiBaseUrl: nextUrl }, () => {
      setApiBaseUrl(nextUrl);
      setStatusNote(`Endpoint: ${nextUrl.includes('127.0.0.1') ? 'Local Dev' : 'Vercel Cloud'}`);
    });
  }

  function triggerOnTab() {
    if (!tabId) return;
    chrome.tabs.sendMessage(tabId, { type: 'OPEN_COMPANION', action: 'say_it_better' }).catch(() => {
      setStatusNote('Focus a text box on the page first, then press Alt+Shift+Space.');
    });
  }

  const badgeLabel = isSensitive
    ? 'Protected Site'
    : isAllowed
      ? 'Ready on this page'
      : 'Paused on this site';

  const thinkLabel = prefs?.thinking_language ?? 'hi-Latn';
  const outLabel = prefs?.default_output_language ?? 'en-IN';

  return (
    <main
      className="vani-root"
      style={{
        width: '340px',
        background: 'var(--vani-bg-canvas)',
        color: 'var(--vani-ink-primary)',
      }}
    >
      <div
        style={{
          padding: '16px 18px',
          background: 'var(--vani-bg-subtle)',
          borderBottom: '1px solid var(--vani-border)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--vani-accent-primary)',
              background: 'var(--vani-accent-primary-soft)',
              padding: '3px 8px',
              borderRadius: '99px',
            }}
          >
            {badgeLabel}
          </span>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--vani-ink-muted)' }}>
            {hasToken ? 'Synced' : 'Guest Mode'}
          </span>
        </div>

        <h1
          style={{
            margin: '8px 0 4px',
            fontFamily: 'var(--vani-font-editorial)',
            fontSize: '19px',
            fontWeight: 500,
          }}
        >
          {host || 'Browser Tab'}
        </h1>
        <p style={{ margin: 0, fontSize: '12px', color: 'var(--vani-ink-secondary)' }}>
          Double-way link: works directly inside your social/email box with Alt+Shift+Space.
        </p>
      </div>

      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--vani-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600 }}>Allow on this website</div>
          <div style={{ fontSize: '11.5px', color: 'var(--vani-ink-muted)' }}>
            {isSensitive ? 'Banking & sensitive sites stay blocked' : 'Toggle anytime'}
          </div>
        </div>
        <button
          type="button"
          className="vani-btn vani-btn--secondary"
          disabled={isSensitive}
          onClick={toggleCurrentSite}
          style={{ minHeight: '34px', padding: '6px 12px' }}
        >
          {isSensitive ? 'Blocked' : isAllowed ? 'Pause Site' : 'Enable Site'}
        </button>
      </div>

      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--vani-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600 }}>Voice Route</div>
          <div style={{ fontSize: '11.5px', color: 'var(--vani-ink-muted)' }}>
            {thinkLabel} → {outLabel}
          </div>
        </div>
        <button
          type="button"
          className="vani-btn vani-btn--confirm"
          disabled={isSensitive || !isAllowed}
          onClick={triggerOnTab}
          style={{ minHeight: '34px', padding: '6px 12px' }}
        >
          Open Here
        </button>
      </div>

      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--vani-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600 }}>Two-Way Cloud Sync</div>
          <div style={{ fontSize: '11.5px', color: 'var(--vani-ink-muted)' }}>
            {apiBaseUrl.includes('127.0.0.1') ? 'Localhost:8000' : 'Vercel Cloud'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className="vani-btn vani-btn--secondary"
            onClick={() =>
              switchEndpoint(apiBaseUrl.includes('127.0.0.1') ? PROD_URL : LOCAL_URL)
            }
            style={{ minHeight: '34px', padding: '6px 9px', fontSize: '11.5px' }}
          >
            Switch Env
          </button>
          <button
            type="button"
            className="vani-btn vani-btn--primary"
            onClick={() => chrome.tabs.create({ url: PROD_URL })}
            style={{ minHeight: '34px', padding: '6px 12px' }}
          >
            Studio
          </button>
        </div>
      </div>

      <div
        style={{
          padding: '10px 18px',
          background: 'var(--vani-accent-confirm-soft)',
          color: 'var(--vani-accent-confirm-soft-fg)',
          fontSize: '12px',
          fontWeight: 600,
        }}
      >
        {statusNote || '✓ Password fields blocked · Zero passive keylogging'}
      </div>
    </main>
  );
}
