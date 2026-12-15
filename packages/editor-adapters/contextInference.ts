import type { CommunicationContext } from '../shared-types/index';

export function inferContextFromHost(hostname: string, textSample = ''): CommunicationContext {
  const host = hostname.toLowerCase();
  const sample = textSample.toLowerCase();

  if (host.includes('linkedin.com')) return 'recruiter';
  if (host.includes('web.whatsapp.com')) return 'friend';
  if (host.includes('slack.com')) return 'colleague';
  if (host === 'x.com' || host.endsWith('.x.com') || host.includes('twitter.com')) return 'social_media';
  if (host.includes('mail.google.com') || host.includes('outlook.live.com') || host.includes('outlook.office.com')) {
    if (/(prof|professor|assignment|sir|ma'am|mam|deadline|semester|exam)/.test(sample)) {
      return 'professor';
    }
    return 'colleague';
  }
  if (host.includes('zendesk') || host.includes('freshdesk') || host.includes('intercom')) {
    return 'customer_support';
  }
  return 'colleague';
}
