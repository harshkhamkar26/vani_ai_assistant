import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import tokensCss from '../../../packages/design-system/tokens.css';
import componentsCss from '../../../packages/design-system/components.css';
import {
  UndoRedoManager,
  inferContextFromHost,
  isDefaultSensitiveHost,
  isSensitiveField,
  readIncomingContextFromHost,
  resolveEditorAdapter,
  suggestActionForText,
  type EditorAdapter,
} from '../../../packages/editor-adapters/index';
import type {
  CommunicationContext,
  SayItBetterOutcome,
  TransformResponse,
  WritingAction,
} from '../../../packages/shared-types/index';
import { OverlayApp, type OverlayState } from './OverlayApp';

const HOST_TAG = 'vani-companion-host';
const undoRedo = new UndoRedoManager();

let shadowRoot: ShadowRoot | null = null;
let reactRoot: Root | null = null;
let activeElement: HTMLElement | null = null;
let activeAdapter: EditorAdapter | null = null;
let siteBlocked = false;
let typingDebounceTimer: number | null = null;
let latestTransformRequestId = 0;

let state: OverlayState = {
  open: false,
  triggerOnly: false,
  loading: false,
  errorMsg: null,
  originalText: '',
  incomingText: null,
  action: 'say_it_better',
  outcome: 'more_polite',
  context: 'colleague',
  customInstruction: '',
  hint: null,
  response: null,
  selectedOptionIdx: 0,
  canUndo: false,
  canRedo: false,
  toast: null,
};

function ensureShadowRoot(): Root {
  if (reactRoot && shadowRoot) return reactRoot;
  const host = document.createElement(HOST_TAG);
  host.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;pointer-events:none;';
  document.documentElement.appendChild(host);
  const sr = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `${tokensCss}\n${componentsCss}\n
    .vani-overlay { position: fixed; bottom: 84px; right: 24px; pointer-events: auto; max-width: min(560px, calc(100vw - 32px)); display: grid; gap: 10px; }
  `;
  sr.appendChild(style);
  const container = document.createElement('div');
  container.id = 'vani-container';
  sr.appendChild(container);
  shadowRoot = sr;
  reactRoot = createRoot(container);
  return reactRoot;
}

function setState(patch: Partial<OverlayState>) {
  state = {
    ...state,
    ...patch,
    canUndo: activeElement ? undoRedo.canUndo(activeElement) : false,
    canRedo: activeElement ? undoRedo.canRedo(activeElement) : false,
  };
  render();
}

function render() {
  const root = ensureShadowRoot();
  root.render(
    <OverlayApp
      state={state}
      handlers={{
        onOpenFromLauncher: () => {
          void requestTransform(state.hint?.action || state.action, state.hint?.outcome || state.outcome, state.context);
        },
        onQuickChip: (action: WritingAction, outcome: SayItBetterOutcome) => {
          setState({ action, outcome });
          void requestTransform(action, outcome, state.context);
        },
        onSelectAction: (action: WritingAction) => {
          setState({ action });
          void requestTransform(action, state.outcome, state.context);
        },
        onSelectOutcome: (outcome: SayItBetterOutcome) => {
          setState({ outcome });
          void requestTransform(state.action, outcome, state.context);
        },
        onSelectContext: (context: CommunicationContext) => {
          setState({ context });
          void requestTransform(state.action, state.outcome, context);
        },
        onChangeCustomInstruction: (customInstruction: string) => {
          setState({ customInstruction });
        },
        onSelectVariant: (selectedOptionIdx: number) => {
          setState({ selectedOptionIdx });
        },
        onReplace: () => {
          if (!activeElement || !activeAdapter || !state.response) return;
          const options = [state.response.primary, ...state.response.alternatives];
          const chosen = options[state.selectedOptionIdx] ?? state.response.primary;
          const prev = activeAdapter.readText(activeElement);
          const res = activeAdapter.replaceText(activeElement, chosen.text);
          if (res.ok) {
            undoRedo.record(activeElement, prev);
            setState({ originalText: chosen.text, toast: 'Replaced cleanly' });
          } else {
            navigator.clipboard?.writeText(chosen.text).catch(() => {});
            setState({ toast: res.reason || 'Copied to clipboard.' });
          }
        },
        onCopy: () => {
          if (!state.response) return;
          const options = [state.response.primary, ...state.response.alternatives];
          const chosen = options[state.selectedOptionIdx] ?? state.response.primary;
          navigator.clipboard?.writeText(chosen.text).catch(() => {});
          setState({ toast: 'Copied!' });
        },
        onUndo: () => {
          if (!activeElement || !activeAdapter) return;
          const curr = activeAdapter.readText(activeElement);
          const prev = undoRedo.undo(activeElement, curr);
          if (prev !== null) {
            activeAdapter.replaceText(activeElement, prev);
            setState({ originalText: prev, toast: 'Reverted cleanly' });
          }
        },
        onRedo: () => {
          if (!activeElement || !activeAdapter) return;
          const curr = activeAdapter.readText(activeElement);
          const next = undoRedo.redo(activeElement, curr);
          if (next !== null) {
            activeAdapter.replaceText(activeElement, next);
            setState({ originalText: next, toast: 'Redone cleanly' });
          }
        },
        onRetry: () => void requestTransform(state.action, state.outcome, state.context),
        onClose: () => setState({ open: false, triggerOnly: false }),
      }}
    />
  );
}

async function requestTransform(
  action: WritingAction,
  outcome: SayItBetterOutcome,
  context: CommunicationContext
): Promise<void> {
  if (!activeElement || !activeAdapter) return;
  const rawText = activeAdapter.readText(activeElement).trim();
  const incoming =
    activeAdapter.readIncomingContext?.(activeElement) ??
    readIncomingContextFromHost(location.hostname, activeElement);
  const text = rawText || (action === 'generate_reply' && incoming ? incoming : '');

  if (!text) {
    setState({
      open: true,
      triggerOnly: false,
      loading: false,
      originalText: '',
      incomingText: incoming,
      hint: suggestActionForText('', Boolean(incoming)),
      errorMsg: 'Type or select a few words first, then click an action.',
    });
    return;
  }

  setState({
    open: true,
    triggerOnly: false,
    loading: true,
    errorMsg: null,
    originalText: rawText || incoming || '',
    incomingText: incoming,
    hint: suggestActionForText(text, Boolean(incoming)),
    toast: null,
  });

  const reqSeq = ++latestTransformRequestId;
  chrome.runtime.sendMessage(
    {
      type: 'RUN_TRANSFORM',
      payload: {
        text,
        action,
        outcome,
        context,
        target_language: 'auto',
        custom_instruction: state.customInstruction.trim() || null,
        incoming_message: incoming,
        variant_count: 5,
        client_platform: 'chrome_extension',
      },
    },
    (res) => {
      if (reqSeq !== latestTransformRequestId) return; // Discard stale responses cleanly
      if (chrome.runtime.lastError || !res?.ok) {
        setState({
          loading: false,
          errorMsg: res?.error || 'Could not reach Vani helper. Please try again.',
        });
        return;
      }
      setState({
        loading: false,
        errorMsg: null,
        response: res.data as TransformResponse,
        selectedOptionIdx: 0,
      });
    }
  );
}

function checkSiteStatus(): void {
  if (isDefaultSensitiveHost(location.hostname)) {
    siteBlocked = true;
    return;
  }
  chrome.runtime.sendMessage({ type: 'CHECK_SITE_ALLOWED', hostname: location.hostname }, (res) => {
    if (res && res.allowed === false) siteBlocked = true;
  });
}

function summonOnElement(el: HTMLElement | null, action: WritingAction = 'say_it_better'): void {
  if (siteBlocked || !el || isSensitiveField(el)) return;
  const adapter = resolveEditorAdapter(el, location.hostname);
  if (!adapter) return;
  activeElement = el;
  activeAdapter = adapter;
  const ctx = inferContextFromHost(location.hostname, adapter.readText(el));
  setState({ action, context: ctx });
  void requestTransform(action, state.outcome, ctx);
}

// Show compact floating trigger button while focused in a supported non-sensitive field
document.addEventListener('focusin', (e) => {
  if (siteBlocked) return;
  const el = e.target as HTMLElement | null;
  if (!el || isSensitiveField(el)) return;
  const adapter = resolveEditorAdapter(el, location.hostname);
  if (!adapter) return;
  activeElement = el;
  activeAdapter = adapter;
  const text = adapter.readText(el);
  const incoming =
    adapter.readIncomingContext?.(el) ?? readIncomingContextFromHost(location.hostname, el);
  if (!state.open) {
    setState({
      triggerOnly: true,
      context: inferContextFromHost(location.hostname, text),
      hint: suggestActionForText(text, Boolean(incoming)),
    });
  }
});

// Zero-network 350ms debounced real-time local suggestion updates while typing
document.addEventListener('input', (e) => {
  if (siteBlocked) return;
  const el = e.target as HTMLElement | null;
  if (!el || el !== activeElement || isSensitiveField(el) || !activeAdapter) return;
  if (typingDebounceTimer) window.clearTimeout(typingDebounceTimer);
  typingDebounceTimer = window.setTimeout(() => {
    if (!activeElement || !activeAdapter) return;
    const text = activeAdapter.readText(activeElement);
    if (text.trim().length < 6) return;
    const incoming =
      activeAdapter.readIncomingContext?.(activeElement) ?? readIncomingContextFromHost(location.hostname, activeElement);
    setState({
      context: inferContextFromHost(location.hostname, text),
      hint: suggestActionForText(text, Boolean(incoming)),
    });
  }, 350);
});

document.addEventListener('mouseup', () => {
  if (siteBlocked) return;
  const el = document.activeElement as HTMLElement | null;
  if (!el || isSensitiveField(el)) return;
  const sel = window.getSelection()?.toString().trim() || '';
  if (sel.length < 3) return;
  const adapter = resolveEditorAdapter(el, location.hostname);
  if (!adapter) return;
  activeElement = el;
  activeAdapter = adapter;
  const incoming =
    adapter.readIncomingContext?.(el) ?? readIncomingContextFromHost(location.hostname, el);
  setState({
    open: true,
    triggerOnly: false,
    loading: false,
    errorMsg: null,
    originalText: adapter.readText(el),
    incomingText: incoming,
    hint: suggestActionForText(sel, Boolean(incoming)),
    context: inferContextFromHost(location.hostname, sel),
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setState({ open: false, triggerOnly: false });
  }
});

// Two-way Web Dashboard <-> Extension Sync Bridge (Vani Studio origins only)
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.type !== 'VANI_BRIDGE_SYNC') return;
  const allowedOrigin =
    location.hostname === 'vani-ai-companion.vercel.app' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1';
  if (!allowedOrigin) return;
  chrome.runtime.sendMessage(
    {
      type: 'SYNC_FROM_WEB_APP',
      apiBaseUrl: e.data.apiBaseUrl,
      authToken: e.data.authToken,
      preferences: e.data.preferences,
    },
    (ack) => {
      if (ack?.ok) {
        window.postMessage({ type: 'VANI_BRIDGE_ACK' }, window.location.origin);
      }
    }
  );
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'OPEN_COMPANION') {
    summonOnElement(document.activeElement as HTMLElement | null, msg.action || 'say_it_better');
  }
});

checkSiteStatus();
