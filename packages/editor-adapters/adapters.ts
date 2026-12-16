export interface ReplaceResult {
  ok: boolean;
  mode: 'replaced' | 'copy_fallback';
  reason?: string;
}

export interface EditorAdapter {
  readonly id: string;
  matches(el: HTMLElement, hostname: string): boolean;
  readText(el: HTMLElement): string;
  readIncomingContext?(el: HTMLElement): string | null;
  replaceText(el: HTMLElement, nextText: string): ReplaceResult;
}

export class UndoRedoManager {
  private undoMap = new WeakMap<HTMLElement, string[]>();
  private redoMap = new WeakMap<HTMLElement, string[]>();

  record(el: HTMLElement, previousText: string): void {
    const stack = this.undoMap.get(el) ?? [];
    stack.push(previousText);
    this.undoMap.set(el, stack);
    this.redoMap.set(el, []);
  }

  canUndo(el: HTMLElement): boolean {
    return (this.undoMap.get(el)?.length ?? 0) > 0;
  }

  canRedo(el: HTMLElement): boolean {
    return (this.redoMap.get(el)?.length ?? 0) > 0;
  }

  undo(el: HTMLElement, currentText: string): string | null {
    const stack = this.undoMap.get(el);
    if (!stack || stack.length === 0) return null;
    const prev = stack.pop()!;
    const redo = this.redoMap.get(el) ?? [];
    redo.push(currentText);
    this.redoMap.set(el, redo);
    return prev;
  }

  redo(el: HTMLElement, currentText: string): string | null {
    const redo = this.redoMap.get(el);
    if (!redo || redo.length === 0) return null;
    const next = redo.pop()!;
    const stack = this.undoMap.get(el) ?? [];
    stack.push(currentText);
    this.undoMap.set(el, stack);
    return next;
  }
}

export const StandardInputAdapter: EditorAdapter = {
  id: 'standard-input',
  matches(el) {
    return el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type !== 'password');
  },
  readText(el) {
    return (el as HTMLInputElement | HTMLTextAreaElement).value;
  },
  replaceText(el, nextText) {
    const input = el as HTMLInputElement | HTMLTextAreaElement;
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) {
      setter.call(input, nextText);
    } else {
      input.value = nextText;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true, mode: 'replaced' };
  },
};

export const GoogleDocsFallbackAdapter: EditorAdapter = {
  id: 'google-docs-fallback',
  matches(el, hostname) {
    return (
      hostname.includes('docs.google.com') ||
      Boolean(el.closest('.kix-appview-editor')) ||
      el.classList.contains('docs-texteventtarget-iframe')
    );
  },
  readText() {
    return window.getSelection()?.toString() ?? '';
  },
  replaceText() {
    return {
      ok: false,
      mode: 'copy_fallback',
      reason: 'Google Docs uses a custom canvas editor—use Copy and paste with Ctrl+V.',
    };
  },
};

function replaceContentEditable(el: HTMLElement, nextText: string): ReplaceResult {
  el.focus();
  const sel = window.getSelection();
  if (sel) {
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const inserted = typeof document.execCommand === 'function' && document.execCommand('insertText', false, nextText);
  if (!inserted) {
    let pasted = false;
    if (typeof ClipboardEvent === 'function' && typeof DataTransfer === 'function') {
      const dt = new DataTransfer();
      dt.setData('text/plain', nextText);
      pasted = el.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt })
      );
    }
    if (!pasted) {
      el.textContent = nextText;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: nextText }));
    }
  }
  return { ok: true, mode: 'replaced' };
}

export const RichSiteAdapter: EditorAdapter = {
  id: 'rich-site-contenteditable',
  matches(el) {
    return el.isContentEditable || el.getAttribute('role') === 'textbox';
  },
  readText(el) {
    return el.innerText || el.textContent || '';
  },
  readIncomingContext(el) {
    return readIncomingContextFromHost(typeof location !== 'undefined' ? location.hostname : '', el);
  },
  replaceText(el, nextText) {
    return replaceContentEditable(el, nextText);
  },
};

const INCOMING_SELECTORS_BY_HOST: ReadonlyArray<{ hostMatch: string; selectors: string[] }> = [
  {
    hostMatch: 'web.whatsapp.com',
    selectors: [
      '.message-in .selectable-text',
      '[data-testid="msg-container"] .selectable-text',
      '[data-testid="msg-container"] span[dir="ltr"]',
    ],
  },
  { hostMatch: 'mail.google.com', selectors: ['.a3s.aiL', '[data-message-id] .ii'] },
  { hostMatch: 'outlook.', selectors: ['[aria-label="Message body"]', '.ReadingPaneContent'] },
  { hostMatch: 'linkedin.com', selectors: ['.msg-s-event-listitem__body', '.feed-shared-update-v2__description'] },
  { hostMatch: 'slack.com', selectors: ['[data-qa="message_text"]', '.c-message_kit__text'] },
  { hostMatch: 'discord.com', selectors: ['[class*="messageContent"]', '[id^="message-content-"]'] },
  { hostMatch: 'instagram.com', selectors: ['[role="row"] [dir="auto"]', 'div[role="presentation"] span'] },
  { hostMatch: 'x.com', selectors: ['[data-testid="tweetText"]', '[data-testid="messageEntry"]'] },
  { hostMatch: 'twitter.com', selectors: ['[data-testid="tweetText"]', '[data-testid="messageEntry"]'] },
];

export function readIncomingContextFromHost(hostname: string, activeEl?: HTMLElement | null): string | null {
  if (typeof document === 'undefined') return null;
  const host = hostname.toLowerCase();
  const hostEntry = INCOMING_SELECTORS_BY_HOST.find((entry) => host.includes(entry.hostMatch));
  const candidates = [
    ...(hostEntry?.selectors ?? []),
    '[data-vani-incoming]',
    '[data-incoming-message]',
  ];

  for (const selector of candidates) {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const filtered = nodes.filter((node) => !activeEl || !activeEl.contains(node));
    const lastNode = filtered[filtered.length - 1];
    const text = (lastNode?.innerText || lastNode?.textContent || '').trim();
    if (text) return text.slice(0, 1200);
  }
  return null;
}

export type SocialDeepLinkChannel = 'whatsapp' | 'gmail' | 'x' | 'linkedin';

export function buildSocialDeepLink(channel: SocialDeepLinkChannel, text: string, subject = 'Quick note'): string {
  const encoded = encodeURIComponent(text);
  switch (channel) {
    case 'whatsapp':
      return `https://wa.me/?text=${encoded}`;
    case 'gmail':
      return `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encoded}`;
    case 'x':
      return `https://x.com/intent/tweet?text=${encoded}`;
    case 'linkedin':
      return `https://www.linkedin.com/feed/?shareActive=true&text=${encoded}`;
  }
}

export const ADAPTER_REGISTRY: readonly EditorAdapter[] = [
  GoogleDocsFallbackAdapter,
  StandardInputAdapter,
  RichSiteAdapter,
];

export function resolveEditorAdapter(el: HTMLElement, hostname: string): EditorAdapter | null {
  return ADAPTER_REGISTRY.find((adapter) => adapter.matches(el, hostname)) ?? null;
}
