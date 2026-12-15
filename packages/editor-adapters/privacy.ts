export const DEFAULT_SENSITIVE_DOMAINS: readonly string[] = [
  'chase.com',
  'bankofamerica.com',
  'wellsfargo.com',
  'hdfcbank.com',
  'icicibank.com',
  'sbi.co.in',
  'axisbank.com',
  'kotak.com',
  'paypal.com',
  'stripe.com',
  'incometax.gov.in',
  'accounts.google.com',
];

const SENSITIVE_HOST_KEYWORDS = ['netbanking', 'onlinebanking', 'checkout', 'pay.', 'billing.'];

export function isDefaultSensitiveHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (DEFAULT_SENSITIVE_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
    return true;
  }
  return SENSITIVE_HOST_KEYWORDS.some((kw) => host.includes(kw));
}

export function isSensitiveField(el: HTMLElement | null): boolean {
  if (!el) return true;
  if (el.getAttribute('data-vani-ignore') === 'true') return true;
  if (el instanceof HTMLInputElement) {
    const t = (el.type || 'text').toLowerCase();
    if (t === 'password' || t === 'hidden' || t === 'email' && el.autocomplete === 'off') {
      if (t === 'password' || t === 'hidden') return true;
    }
    if (['password', 'hidden', 'number', 'tel'].includes(t) && el.autocomplete.startsWith('cc-')) {
      return true;
    }
    const ac = (el.autocomplete || '').toLowerCase();
    if (ac.includes('password') || ac.startsWith('cc-') || ac === 'one-time-code') {
      return true;
    }
  }
  const nameOrId = `${el.getAttribute('name') || ''} ${el.id || ''}`.toLowerCase();
  if (/(password|passcode|pin|cvv|cardnumber|ssn|otp)/.test(nameOrId)) {
    return true;
  }
  return false;
}
