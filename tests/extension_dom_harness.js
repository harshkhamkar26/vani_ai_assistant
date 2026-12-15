/** @type {any} */
const testGlobal = globalThis;

// Local chrome.* test shim so apps/extension/dist/content.js executes in standalone Chromium
testGlobal.chrome = {
  runtime: {
    lastError: null,
    onMessage: {
      /** @param {(msg: any) => void} fn */
      addListener: (fn) => {
        testGlobal.__vaniTrigger = fn;
      },
    },
    /**
     * @param {any} msg
     * @param {(resp: any) => void} cb
     */
    sendMessage: (msg, cb) => {
      if (msg.type === 'CHECK_SITE_ALLOWED') {
        cb({ allowed: true, isSensitive: false });
      } else if (msg.type === 'RUN_TRANSFORM') {
        testGlobal.__lastTransformPayload = msg.payload;
        cb({
          ok: true,
          data: {
            request_id: 'req_test',
            detected_language: 'hi-Latn+en',
            target_language: 'en-IN',
            context: msg.payload.context,
            primary: {
              label: 'More Polite',
              text: 'Dear Professor, I cannot submit tomorrow due to pending work.',
              reassurance_note: 'Kept your respectful request.',
            },
            alternatives: [{ label: 'Shorter', text: 'May I submit a day late?' }],
            provider: 'mock',
            model: 'vani-mock-v1',
            latency_ms: 12,
          },
        });
      }
    },
  },
};

/** @param {number} ms */
const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

window.addEventListener('load', async () => {
  /** @type {Record<string, boolean>} */
  const results = {};

  // 1. Test password field is blocked
  const pw = document.getElementById('secretPass');
  pw?.focus();
  testGlobal.__vaniTrigger?.({ type: 'OPEN_COMPANION', action: 'say_it_better' });
  await waitMs(40);
  results.passwordBlocked = !document.querySelector('vani-companion-host');

  // 2. Test textarea summoning, Shadow DOM style isolation, Replace, and Undo
  const ta = /** @type {HTMLTextAreaElement | null} */ (document.getElementById('plainTextarea'));
  const originalVal = ta?.value ?? '';
  ta?.focus();
  testGlobal.__vaniTrigger?.({ type: 'OPEN_COMPANION', action: 'say_it_better' });
  await waitMs(120);

  const host = document.querySelector('vani-companion-host');
  const sr = host?.shadowRoot ?? null;
  const replaceBtn = sr?.getElementById('vani-replace') ?? null;
  const computedBg = replaceBtn ? getComputedStyle(replaceBtn).backgroundColor : 'none';
  const computedSpacing = replaceBtn ? getComputedStyle(replaceBtn).letterSpacing : 'none';
  results.shadowMounted = Boolean(sr);
  results.styleIsolated = computedBg !== 'rgb(255, 0, 0)' && computedSpacing !== '8px';

  replaceBtn?.click();
  await waitMs(50);
  results.replacedText = ta?.value === 'Dear Professor, I cannot submit tomorrow due to pending work.';

  sr?.getElementById('vani-undo')?.click();
  await waitMs(50);
  results.undidText = ta?.value === originalVal;

  // 3. Test plain <input type="text">
  const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('plainInput'));
  inp?.focus();
  testGlobal.__vaniTrigger?.({ type: 'OPEN_COMPANION', action: 'say_it_better' });
  await waitMs(120);
  sr?.getElementById('vani-replace')?.click();
  await waitMs(50);
  results.inputReplaced = Boolean(inp?.value.includes('Dear Professor'));
  sr?.getElementById('vani-undo')?.click();
  await waitMs(50);
  results.inputUndid = inp?.value === 'tell manager need one more day';

  // 4. Test <div contenteditable="true">
  const ce = document.getElementById('plainEditable');
  ce?.focus();
  testGlobal.__vaniTrigger?.({ type: 'OPEN_COMPANION', action: 'say_it_better' });
  await waitMs(120);
  sr?.getElementById('vani-replace')?.click();
  await waitMs(50);
  results.contentEditableReplaced = Boolean(ce?.textContent?.includes('Dear Professor'));
  sr?.getElementById('vani-undo')?.click();
  await waitMs(50);
  results.contentEditableUndid = ce?.textContent === 'hi mam apply kiya tha internship ke liye';

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await waitMs(80);
  results.incomingCaptured = Boolean(testGlobal.__lastTransformPayload?.incoming_message?.includes('Friday'));
  results.escapeDismissed = sr?.getElementById('vani-container')?.innerHTML === '';

  const out = document.createElement('pre');
  out.id = 'harness-results';
  out.textContent = JSON.stringify(results);
  document.body.appendChild(out);
});
