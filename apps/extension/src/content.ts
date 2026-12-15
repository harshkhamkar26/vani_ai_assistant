import tokensCss from '../../../packages/design-system/tokens.css';
import componentsCss from '../../../packages/design-system/components.css';
import {
  UndoRedoManager,
  inferContextFromHost,
  isDefaultSensitiveHost,
  isSensitiveField,
  resolveEditorAdapter,
  type EditorAdapter,
} from '../../../packages/editor-adapters/index';
import {
  COMMUNICATION_CONTEXTS,
  SAY_IT_BETTER_OUTCOMES,
  type CommunicationContext,
  type SayItBetterOutcome,
  type TransformResponse,
  type WritingAction,
} from '../../../packages/shared-types/index';

const HOST_TAG = 'vani-companion-host';
const undoRedo = new UndoRedoManager();

let shadowRoot: ShadowRoot | null = null;
let activeElement: HTMLElement | null = null;
let activeAdapter: EditorAdapter | null = null;
let currentContext: CommunicationContext = 'colleague';
let currentAction: WritingAction = 'say_it_better';
let currentOutcome: SayItBetterOutcome = 'more_polite';
let currentResponse: TransformResponse | null = null;
let selectedOptionIdx = 0;
let siteBlocked = false;

function ensureShadowHost(): ShadowRoot {
  if (shadowRoot) return shadowRoot;
  const host = document.createElement(HOST_TAG);
  host.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;pointer-events:none;';
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `${tokensCss}\n${componentsCss}\n
    .vani-overlay { position: fixed; bottom: 24px; right: 24px; pointer-events: auto; max-width: min(560px, calc(100vw - 32px)); display: grid; gap: 10px; }
  `;
  root.appendChild(style);
  const container = document.createElement('div');
  container.className = 'vani-root vani-overlay';
  container.id = 'vani-container';
  root.appendChild(container);
  shadowRoot = root;
  return root;
}

function getContainer(): HTMLElement {
  const root = ensureShadowHost();
  return root.getElementById('vani-container')!;
}

function dismissCompanion(): void {
  const c = shadowRoot?.getElementById('vani-container');
  if (c) c.innerHTML = '';
}

function renderToolbarAndCard(loading = false, errorMsg: string | null = null): void {
  if (!activeElement || !activeAdapter) return;
  const container = getContainer();
  const originalText = activeAdapter.readText(activeElement);
  const options = currentResponse ? [currentResponse.primary, ...currentResponse.alternatives] : [];
  const chosen = options[selectedOptionIdx] ?? currentResponse?.primary;

  container.innerHTML = `
    <div class="vani-toolbar ${loading ? 'is-loading' : ''} ${errorMsg ? 'is-error' : ''}" role="toolbar" aria-label="Vani actions">
      <button class="vani-btn ${currentAction === 'say_it_better' ? 'vani-btn--primary' : 'vani-btn--secondary'}" data-action="say_it_better" type="button">Say It Better</button>
      <button class="vani-btn ${currentAction === 'intent_mode' ? 'vani-btn--primary' : 'vani-btn--secondary'}" data-action="intent_mode" type="button">From Idea</button>
      <button class="vani-btn ${currentAction === 'fix_grammar' ? 'vani-btn--primary' : 'vani-btn--secondary'}" data-action="fix_grammar" type="button">Fix</button>
      <button class="vani-btn ${currentAction === 'translate' ? 'vani-btn--primary' : 'vani-btn--secondary'}" data-action="translate" type="button">Translate</button>
      <select class="vani-context-badge" id="vani-ctx-select" aria-label="Communication context">
        ${COMMUNICATION_CONTEXTS.map(
          (c) => `<option value="${c.id}" ${c.id === currentContext ? 'selected' : ''}>To: ${c.label}</option>`
        ).join('')}
      </select>
      <button class="vani-btn vani-btn--secondary" id="vani-close" type="button" aria-label="Close helper">Esc</button>
    </div>

    ${
      loading || errorMsg || currentResponse
        ? `<article class="vani-card" aria-live="polite" aria-busy="${loading}">
            <div class="vani-card-header">
              <span class="vani-card-kicker">${
                loading
                  ? 'Refining your words…'
                  : currentResponse
                  ? `Understood: ${currentResponse.detected_language} → ${currentResponse.target_language}`
                  : 'Vani Helper'
              }</span>
              <span style="font-size:12px;color:var(--vani-ink-muted);">Never sends automatically</span>
            </div>
            ${
              currentAction === 'say_it_better'
                ? `<div class="vani-card-strip">
                    ${SAY_IT_BETTER_OUTCOMES.map(
                      (o) =>
                        `<button class="vani-chip ${o.id === currentOutcome ? 'is-active' : ''}" data-outcome="${o.id}" type="button">${o.label}</button>`
                    ).join('')}
                  </div>`
                : ''
            }
            ${
              options.length > 1
                ? `<div class="vani-card-strip">
                    ${options
                      .map(
                        (opt, i) =>
                          `<button class="vani-chip ${i === selectedOptionIdx ? 'is-active' : ''}" data-vidx="${i}" type="button">${opt.label}</button>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
            <div class="vani-card-body">
              ${
                errorMsg
                  ? `<div class="vani-alert-error" role="alert">
                      <span>${escapeHtml(errorMsg)}</span>
                      <button class="vani-btn vani-btn--secondary" id="vani-retry" type="button">Try Again</button>
                    </div>`
                  : loading
                  ? `<div class="vani-skeleton" style="width:92%;"></div><div class="vani-skeleton" style="width:74%;"></div>`
                  : `<div>
                      <div class="vani-label-caps">What you wrote</div>
                      <div class="vani-original-text">${escapeHtml(originalText)}</div>
                    </div>
                    <div>
                      <div class="vani-label-caps">Suggested phrasing</div>
                      <div class="vani-suggested-text">${escapeHtml(chosen?.text || '')}</div>
                    </div>
                    ${
                      chosen?.reassurance_note
                        ? `<div class="vani-reassurance">✓ ${escapeHtml(chosen.reassurance_note)}</div>`
                        : ''
                    }`
              }
            </div>
            ${
              !loading && !errorMsg && chosen
                ? `<div class="vani-card-footer">
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button class="vani-btn vani-btn--confirm" id="vani-replace" type="button">Use This</button>
                      <button class="vani-btn vani-btn--secondary" id="vani-copy" type="button">Copy</button>
                      <button class="vani-btn vani-btn--secondary" id="vani-undo" type="button" ${
                        undoRedo.canUndo(activeElement) ? '' : 'disabled'
                      }>Go Back (Undo)</button>
                      <button class="vani-btn vani-btn--secondary" id="vani-redo" type="button" ${
                        undoRedo.canRedo(activeElement) ? '' : 'disabled'
                      }>Redo</button>
                    </div>
                    <span id="vani-inline-toast" style="font-size:12.5px;font-weight:600;color:var(--vani-accent-confirm);"></span>
                  </div>`
                : ''
            }
          </article>`
        : ''
    }
  `;

  wireListeners();
}

function wireListeners(): void {
  const root = ensureShadowHost();
  const c = getContainer();
  c.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentAction = btn.dataset.action as WritingAction;
      void requestTransform();
    });
  });

  c.querySelectorAll<HTMLButtonElement>('[data-outcome]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentOutcome = btn.dataset.outcome as SayItBetterOutcome;
      void requestTransform();
    });
  });

  c.querySelectorAll<HTMLButtonElement>('[data-vidx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedOptionIdx = Number(btn.dataset.vidx || 0);
      renderToolbarAndCard(false, null);
    });
  });

  root.getElementById('vani-ctx-select')?.addEventListener('change', (e: Event) => {
    currentContext = (e.target as HTMLSelectElement).value as CommunicationContext;
    void requestTransform();
  });

  root.getElementById('vani-close')?.addEventListener('click', dismissCompanion);
  root.getElementById('vani-retry')?.addEventListener('click', () => void requestTransform());

  root.getElementById('vani-replace')?.addEventListener('click', () => {
    if (!activeElement || !activeAdapter || !currentResponse) return;
    const options = [currentResponse.primary, ...currentResponse.alternatives];
    const chosen = options[selectedOptionIdx] ?? currentResponse.primary;
    const prev = activeAdapter.readText(activeElement);
    const res = activeAdapter.replaceText(activeElement, chosen.text);
    const toast = root.getElementById('vani-inline-toast');
    if (res.ok) {
      undoRedo.record(activeElement, prev);
      renderToolbarAndCard(false, null);
      const t2 = root.getElementById('vani-inline-toast');
      if (t2) t2.textContent = 'Replaced cleanly';
    } else {
      navigator.clipboard?.writeText(chosen.text).catch(() => {});
      if (toast) toast.textContent = res.reason || 'Copied to clipboard.';
    }
  });

  root.getElementById('vani-copy')?.addEventListener('click', () => {
    if (!currentResponse) return;
    const options = [currentResponse.primary, ...currentResponse.alternatives];
    const chosen = options[selectedOptionIdx] ?? currentResponse.primary;
    navigator.clipboard?.writeText(chosen.text).catch(() => {});
    const toast = root.getElementById('vani-inline-toast');
    if (toast) toast.textContent = 'Copied!';
  });

  root.getElementById('vani-undo')?.addEventListener('click', () => {
    if (!activeElement || !activeAdapter) return;
    const curr = activeAdapter.readText(activeElement);
    const prev = undoRedo.undo(activeElement, curr);
    if (prev !== null) {
      activeAdapter.replaceText(activeElement, prev);
      renderToolbarAndCard(false, null);
    }
  });

  root.getElementById('vani-redo')?.addEventListener('click', () => {
    if (!activeElement || !activeAdapter) return;
    const curr = activeAdapter.readText(activeElement);
    const next = undoRedo.redo(activeElement, curr);
    if (next !== null) {
      activeAdapter.replaceText(activeElement, next);
      renderToolbarAndCard(false, null);
    }
  });
}

async function requestTransform(): Promise<void> {
  if (!activeElement || !activeAdapter) return;
  const text = activeAdapter.readText(activeElement).trim();
  if (!text) {
    renderToolbarAndCard(false, 'Type or select a few words first, then click an action.');
    return;
  }
  renderToolbarAndCard(true, null);

  chrome.runtime.sendMessage(
    {
      type: 'RUN_TRANSFORM',
      payload: {
        text,
        action: currentAction,
        outcome: currentOutcome,
        context: currentContext,
        target_language: 'auto',
        variant_count: 5,
        client_platform: 'chrome_extension',
      },
    },
    (res) => {
      if (chrome.runtime.lastError || !res?.ok) {
        renderToolbarAndCard(false, res?.error || 'Could not reach Vani helper. Please try again.');
        return;
      }
      currentResponse = res.data as TransformResponse;
      selectedOptionIdx = 0;
      renderToolbarAndCard(false, null);
    }
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
  currentAction = action;
  currentContext = inferContextFromHost(location.hostname, adapter.readText(el));
  void requestTransform();
}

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
  currentContext = inferContextFromHost(location.hostname, sel);
  renderToolbarAndCard(false, null);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    dismissCompanion();
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'OPEN_COMPANION') {
    summonOnElement(document.activeElement as HTMLElement | null, msg.action || 'say_it_better');
  }
});

checkSiteStatus();
