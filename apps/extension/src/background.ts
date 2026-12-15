import { isDefaultSensitiveHost } from '../../../packages/editor-adapters/index';
import type { TransformRequest, UserPreferences } from '../../../packages/shared-types/index';

const DEFAULT_API_BASE = 'https://vani-ai-companion.vercel.app';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'vani-say-better',
      title: 'Vani: Say It Better',
      contexts: ['selection', 'editable'],
    });
    chrome.contextMenus.create({
      id: 'vani-intent-mode',
      title: 'Vani: Turn Idea into Message',
      contexts: ['selection', 'editable'],
    });
    chrome.contextMenus.create({
      id: 'vani-reply',
      title: 'Vani: Reply to Latest Message',
      contexts: ['selection', 'editable'],
    });
    chrome.contextMenus.create({
      id: 'vani-translate',
      title: 'Vani: Translate by Meaning',
      contexts: ['selection', 'editable'],
    });
  });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'trigger-companion') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'OPEN_COMPANION', action: 'say_it_better' }).catch(() => {});
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  const actionMap: Record<string, string> = {
    'vani-say-better': 'say_it_better',
    'vani-intent-mode': 'intent_mode',
    'vani-reply': 'generate_reply',
    'vani-translate': 'translate',
  };
  const action = actionMap[String(info.menuItemId)] || 'say_it_better';
  chrome.tabs.sendMessage(tab.id, { type: 'OPEN_COMPANION', action }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'CHECK_SITE_ALLOWED') {
    const host = String(message.hostname || '').toLowerCase();
    chrome.storage.local.get(['blockedSites', 'allowedOverrides'], (res) => {
      const blocked: string[] = Array.isArray(res.blockedSites) ? res.blockedSites : [];
      const overrides: string[] = Array.isArray(res.allowedOverrides) ? res.allowedOverrides : [];
      const isSensitive = isDefaultSensitiveHost(host);
      const allowed = isSensitive ? overrides.includes(host) : !blocked.includes(host);
      sendResponse({ allowed, isSensitive });
    });
    return true;
  }

  if (message?.type === 'SYNC_FROM_WEB_APP') {
    const update: Record<string, unknown> = {};
    if (message.apiBaseUrl) update.apiBaseUrl = String(message.apiBaseUrl);
    if (message.authToken !== undefined) update.authToken = message.authToken;
    if (message.preferences) update.preferences = message.preferences;
    chrome.storage.local.set(update, () => sendResponse({ ok: true }));
    return true;
  }

  if (message?.type === 'PUSH_SITE_PERMISSION') {
    void pushSitePermissionToApi(String(message.domain || ''), message.status === 'blocked' ? 'blocked' : 'allowed');
    sendResponse({ ok: true });
    return false;
  }

  if (message?.type === 'RUN_TRANSFORM') {
    handleTransform(message.payload as TransformRequest)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err: Error) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  return false;
});

async function pushSitePermissionToApi(domain: string, status: 'allowed' | 'blocked') {
  if (!domain) return;
  const stored = await chrome.storage.local.get(['apiBaseUrl', 'authToken']);
  const token = stored.authToken ? String(stored.authToken) : null;
  if (!token) return;
  const baseUrl = String(stored.apiBaseUrl || DEFAULT_API_BASE).replace(/\/+$/, '');
  await fetch(`${baseUrl}/v1/sites`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ domain, status }),
  }).catch(() => {});
}

async function handleTransform(payload: TransformRequest) {
  const stored = await chrome.storage.local.get(['apiBaseUrl', 'authToken', 'preferences']);
  const baseUrl = String(stored.apiBaseUrl || DEFAULT_API_BASE).replace(/\/+$/, '');
  const token = stored.authToken ? String(stored.authToken) : null;
  const prefs = (stored.preferences ?? null) as UserPreferences | null;

  const enrichedPayload: TransformRequest = {
    ...payload,
    thinking_language: payload.thinking_language || prefs?.thinking_language || 'hi-Latn',
    target_language:
      !payload.target_language || payload.target_language === 'auto'
        ? prefs?.default_output_language || 'auto'
        : payload.target_language,
    regional_variety: payload.regional_variety || prefs?.regional_variety || 'en-IN',
    style_preference: payload.style_preference || prefs?.tone_preference || 'balanced',
    preserve_mixed_language:
      payload.preserve_mixed_language ?? prefs?.preserve_mixed_language ?? true,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}/v1/transform`, {
      method: 'POST',
      headers,
      body: JSON.stringify(enrichedPayload),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body?.detail?.user_message || 'Vani helper could not refine this message.');
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}
