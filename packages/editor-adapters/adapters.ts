export interface ReplaceResult {
  ok: boolean;
  mode: 'replaced' | 'copy_fallback';
  reason?: string;
}

export interface EditorAdapter {
  readonly id: string;
  matches(el: HTMLElement, hostname: string): boolean;
  readText(el: HTMLElement): string;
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
    el.textContent = nextText;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: nextText }));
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
  replaceText(el, nextText) {
    return replaceContentEditable(el, nextText);
  },
};

export const ADAPTER_REGISTRY: readonly EditorAdapter[] = [
  GoogleDocsFallbackAdapter,
  StandardInputAdapter,
  RichSiteAdapter,
];

export function resolveEditorAdapter(el: HTMLElement, hostname: string): EditorAdapter | null {
  return ADAPTER_REGISTRY.find((adapter) => adapter.matches(el, hostname)) ?? null;
}
