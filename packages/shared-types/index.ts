export type WritingAction =
  | 'say_it_better'
  | 'intent_mode'
  | 'fix_grammar'
  | 'translate'
  | 'change_tone'
  | 'simplify'
  | 'shorten'
  | 'expand'
  | 'explain'
  | 'generate_reply'
  | 'custom';

export type SayItBetterOutcome =
  | 'softer'
  | 'firmer'
  | 'warmer'
  | 'shorter'
  | 'more_polite'
  | 'simpler';

export type IntentVariantKey =
  | 'natural'
  | 'professional'
  | 'short'
  | 'friendly'
  | 'confident';

export type CommunicationContext =
  | 'college'
  | 'professor'
  | 'friend'
  | 'family'
  | 'employer'
  | 'recruiter'
  | 'client'
  | 'colleague'
  | 'social_media'
  | 'customer_support';

export const COMMUNICATION_CONTEXTS: ReadonlyArray<{
  id: CommunicationContext;
  label: string;
}> = [
  { id: 'professor', label: 'Professor' },
  { id: 'college', label: 'College' },
  { id: 'friend', label: 'Friend' },
  { id: 'family', label: 'Family' },
  { id: 'employer', label: 'Employer' },
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'client', label: 'Client' },
  { id: 'colleague', label: 'Colleague' },
  { id: 'social_media', label: 'Social media' },
  { id: 'customer_support', label: 'Customer support' },
];

export const SAY_IT_BETTER_OUTCOMES: ReadonlyArray<{
  id: SayItBetterOutcome;
  label: string;
}> = [
  { id: 'more_polite', label: 'More Polite' },
  { id: 'softer', label: 'Softer' },
  { id: 'warmer', label: 'Warmer' },
  { id: 'shorter', label: 'Shorter' },
  { id: 'firmer', label: 'Firmer' },
  { id: 'simpler', label: 'Simpler' },
];

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: string;
  label: string;
  nativeName: string;
}> = [
  { code: 'auto', label: 'Auto-detect', nativeName: 'Automatic' },
  { code: 'en-IN', label: 'English (Indian)', nativeName: 'English (IN)' },
  { code: 'en-US', label: 'English (US)', nativeName: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)', nativeName: 'English (UK)' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'hi-Latn', label: 'Hinglish (Mixed)', nativeName: 'Hinglish' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'de', label: 'German', nativeName: 'Deutsch' },
  { code: 'pt-BR', label: 'Portuguese', nativeName: 'Português' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية' },
  { code: 'ja', label: 'Japanese', nativeName: '日本語' },
  { code: 'ko', label: 'Korean', nativeName: '한국어' },
  { code: 'zh-Hans', label: 'Chinese', nativeName: '中文' },
];

export interface TransformRequest {
  text: string;
  action: WritingAction;
  outcome?: SayItBetterOutcome;
  context: CommunicationContext;
  target_language?: string;
  thinking_language?: string;
  regional_variety?: string;
  preserve_mixed_language?: boolean;
  custom_instruction?: string | null;
  incoming_message?: string | null;
  variant_count?: number;
  client_platform?: 'chrome_extension' | 'web_dashboard' | 'desktop' | 'mobile';
}

export interface TransformOption {
  label: string;
  variant_key?: IntentVariantKey | string;
  text: string;
  reassurance_note?: string;
}

export interface TransformResponse {
  request_id: string;
  detected_language: string;
  target_language: string;
  context: CommunicationContext;
  primary: TransformOption;
  alternatives: TransformOption[];
  explanation?: string | null;
  provider: string;
  model: string;
  latency_ms: number;
}

export interface ContextLanguageRule {
  context: CommunicationContext;
  output_language: string;
}

export interface UserPreferences {
  thinking_language: string;
  default_output_language: string;
  additional_languages: string[];
  regional_variety: string;
  preserve_mixed_language: boolean;
  theme: 'light' | 'dark' | 'system';
  style_opt_in: boolean;
  style_notes: string;
  context_rules: ContextLanguageRule[];
}

export interface SitePermission {
  domain: string;
  status: 'allowed' | 'blocked';
  is_default_sensitive?: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
}

export interface AuthSession {
  access_token: string;
  token_type: 'bearer';
  user: AuthUser;
}

export interface ApiErrorPayload {
  code: string;
  user_message: string;
  retryable: boolean;
}

export type BridgeChannel =
  | 'whatsapp_business'
  | 'telegram'
  | 'slack'
  | 'gmail'
  | 'linkedin'
  | 'x';

export interface BridgeWebhookRequest {
  channel: BridgeChannel;
  sender_name?: string;
  incoming_message: string;
  draft_intent?: string;
  context?: CommunicationContext;
  target_language?: string;
  preserve_mixed_language?: boolean;
}

export interface BridgeWebhookResponse {
  channel: BridgeChannel;
  sender_name?: string | null;
  requires_user_confirmation: true;
  transform: TransformResponse;
  return_path: {
    mode: 'extension_inject' | 'webhook_reply' | 'deep_link';
    deep_link_url?: string | null;
    summary: string;
  };
}
