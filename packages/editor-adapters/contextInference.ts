import type {
  CommunicationContext,
  SayItBetterOutcome,
  WritingAction,
} from '../shared-types/index';

export function inferContextFromHost(hostname: string, textSample = ''): CommunicationContext {
  const host = hostname.toLowerCase();
  const sample = textSample.toLowerCase();

  if (host.includes('linkedin.com')) return 'recruiter';
  if (host.includes('web.whatsapp.com')) return 'friend';
  if (host.includes('instagram.com')) return 'social_media';
  if (host.includes('discord.com')) return 'colleague';
  if (host.includes('slack.com')) return 'colleague';
  if (host === 'x.com' || host.endsWith('.x.com') || host.includes('twitter.com')) return 'social_media';
  if (host.includes('mail.google.com') || host.includes('outlook.live.com') || host.includes('outlook.office.com')) {
    if (/(prof|professor|assignment|sir|ma'am|mam|deadline|semester|exam|project)/.test(sample)) {
      return 'professor';
    }
    return 'colleague';
  }
  if (host.includes('zendesk') || host.includes('freshdesk') || host.includes('intercom')) {
    return 'customer_support';
  }
  return 'colleague';
}

export interface SmartActionHint {
  action: WritingAction;
  outcome?: SayItBetterOutcome;
  label: string;
}

/**
 * Local-only smart context heuristic (no network calls before explicit user action).
 */
export function suggestActionForText(
  text: string,
  hasIncomingMessage = false
): SmartActionHint {
  const trimmed = text.trim();
  const low = trimmed.toLowerCase();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  if (!trimmed && hasIncomingMessage) {
    return { action: 'generate_reply', label: 'Suggested: Draft Reply from incoming message' };
  }
  if (/^(tell|ask|say)\s+(sir|prof|professor|manager|boss|client|her|him)/i.test(low) || (wordCount > 1 && wordCount <= 10 && !/[.!?]$/.test(trimmed))) {
    return { action: 'intent_mode', label: 'Suggested: Turn rough fragment into 5 complete options' };
  }
  if (/\b(kal|nahi|kar|paunga|thoda|hai|mala|udya|shakanar)\b/i.test(low) || /[\u0900-\u0D7F]/.test(trimmed)) {
    return { action: 'say_it_better', outcome: 'more_polite', label: 'Suggested: Express clearly while preserving intent' };
  }
  if (/\b(impossible|unfair|wrong|hate|stop|cannot|won't)\b/i.test(low)) {
    return { action: 'say_it_better', outcome: 'more_diplomatic', label: 'Suggested: Make Diplomatic' };
  }
  return { action: 'say_it_better', outcome: 'more_polite', label: 'Suggested: Say It Better' };
}
