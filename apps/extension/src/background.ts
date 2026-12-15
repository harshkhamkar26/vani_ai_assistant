import { isDefaultSensitiveHost } from '../../../packages/editor-adapters/index';
import type { TransformRequest } from '../../../packages/shared-types/index';

const DEFAULT_API_BASE = 'http://127.0.0.1:8000';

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

  if (message?.type === 'RUN_TRANSFORM') {
    handleTransform(message.payload as TransformRequest)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err: Error) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  return false;
});

async function handleTransform(payload: TransformRequest) {
  const stored = await chrome.storage.local.get(['apiBaseUrl', 'authToken']);
  const baseUrl = String(stored.apiBaseUrl || DEFAULT_API_BASE).replace(/\/+$/, '');
  const token = stored.authToken ? String(stored.authToken) : null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}/v1/transform`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body?.detail?.user_message || 'Unable to refine text right now. Please try again.');
    }
    return body;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('The writing helper took too long to respond. Your text is safe—please try again.');
    }
    throw err instanceof Error ? err : new Error('Could not connect to writing helper.');
  } finally {
    clearTimeout(timer);
  }
}
