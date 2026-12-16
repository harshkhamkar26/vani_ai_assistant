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
  | 'voice_polish'
  | 'custom';

export type SayItBetterOutcome =
  | 'softer'
  | 'firmer'
  | 'warmer'
  | 'shorter'
  | 'more_polite'
  | 'simpler'
  | 'more_confident'
  | 'more_assertive'
  | 'more_diplomatic'
  | 'more_empathetic';

export type StylePreference =
  | 'balanced'
  | 'concise'
  | 'conversational'
  | 'professional'
  | 'simple';

export type GenerationMode =
  | 'standard'
  | 'gen_z'
  | 'professional'
  | 'simple'
  | 'elder_friendly';

export const GENERATION_MODES: ReadonlyArray<{
  id: GenerationMode;
  label: string;
  description: string;
}> = [
  { id: 'standard', label: 'Standard', description: 'Balanced natural suggestions' },
  { id: 'gen_z', label: 'Gen Z', description: 'Crisp, conversational, zero stiffness' },
  { id: 'professional', label: 'Professional', description: 'Structured workplace & academic tone' },
  { id: 'simple', label: 'Simple', description: 'Plain everyday vocabulary, short clauses' },
  { id: 'elder_friendly', label: 'Elder Friendly', description: 'Larger touch targets & simple language' },
];

export const STYLE_PREFERENCES: ReadonlyArray<{
  id: StylePreference;
  label: string;
}> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'concise', label: 'Concise' },
  { id: 'conversational', label: 'Conversational' },
  { id: 'professional', label: 'Professional' },
  { id: 'simple', label: 'Simple' },
];

export type IntentVariantKey =
  | 'natural'
  | 'professional'
  | 'short'
  | 'friendly'
  | 'confident';

export type CommunicationContext =
  | 'friend'
  | 'best_friend'
  | 'family'
  | 'parent'
  | 'professor'
  | 'university'
  | 'college'
  | 'recruiter'
  | 'employer'
  | 'interviewer'
  | 'client'
  | 'customer'
  | 'colleague'
  | 'manager'
  | 'professional'
  | 'social_media'
  | 'customer_support'
  | 'formal_application'
  | 'general';

export const COMMUNICATION_CONTEXTS: ReadonlyArray<{
  id: CommunicationContext;
  label: string;
}> = [
  { id: 'professor', label: 'Professor' },
  { id: 'university', label: 'University' },
  { id: 'college', label: 'College' },
  { id: 'manager', label: 'Manager' },
  { id: 'employer', label: 'Employer' },
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'interviewer', label: 'Interviewer' },
  { id: 'client', label: 'Client' },
  { id: 'customer', label: 'Customer' },
  { id: 'colleague', label: 'Colleague' },
  { id: 'professional', label: 'Professional' },
  { id: 'formal_application', label: 'Formal Application' },
  { id: 'friend', label: 'Friend' },
  { id: 'best_friend', label: 'Best Friend' },
  { id: 'family', label: 'Family' },
  { id: 'parent', label: 'Parent' },
  { id: 'social_media', label: 'Social media' },
  { id: 'customer_support', label: 'Customer support' },
  { id: 'general', label: 'General Conversation' },
];

export const SAY_IT_BETTER_OUTCOMES: ReadonlyArray<{
  id: SayItBetterOutcome;
  label: string;
  tier: 'primary' | 'emotion';
}> = [
  { id: 'more_polite', label: 'More Polite', tier: 'primary' },
  { id: 'softer', label: 'Softer', tier: 'primary' },
  { id: 'warmer', label: 'Warmer', tier: 'primary' },
  { id: 'shorter', label: 'Shorter', tier: 'primary' },
  { id: 'firmer', label: 'Firmer', tier: 'primary' },
  { id: 'simpler', label: 'Simpler', tier: 'primary' },
  { id: 'more_confident', label: 'Confident', tier: 'emotion' },
  { id: 'more_assertive', label: 'Assertive', tier: 'emotion' },
  { id: 'more_diplomatic', label: 'Diplomatic', tier: 'emotion' },
  { id: 'more_empathetic', label: 'Empathetic', tier: 'emotion' },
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
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'ur', label: 'Urdu', nativeName: 'اردو' },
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
  style_preference?: StylePreference;
  generation_mode?: GenerationMode;
  variant_count?: number;
  client_platform?:
    | 'chrome_extension'
    | 'edge_extension'
    | 'web_dashboard'
    | 'windows_desktop'
    | 'macos_desktop'
    | 'android_ime'
    | 'ios_keyboard'
    | 'desktop'
    | 'mobile';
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
  cache_hit?: boolean;
  route_tier?: string;
  semantic_preserved?: boolean;
  recommended_contexts?: CommunicationContext[];
}

export interface LocalSuggestRequest {
  text: string;
  context?: CommunicationContext;
  target_language?: string;
  generation_mode?: GenerationMode;
}

export interface LocalSuggestChip {
  label: string;
  action: WritingAction;
  outcome: SayItBetterOutcome;
  target_language?: string | null;
}

export interface LocalSuggestResponse {
  detected_language: string;
  code_mixed: boolean;
  recommended_contexts: CommunicationContext[];
  quick_fix: string;
  chips: LocalSuggestChip[];
  complexity_tier: 'local' | 'fast' | 'strong_multilingual';
  latency_ms: number;
  clarity_score?: number;
  tone_signals?: string[];
  friction_warning?: string | null;
}

export interface SummarizeRequest {
  text: string;
  context?: CommunicationContext;
  target_language?: string;
}

export interface SummarizeResponse {
  summary: string;
  action_items: string[];
  detected_language: string;
  suggested_reply: string;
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
  tone_preference: StylePreference;
  generation_mode?: GenerationMode;
  preferred_shortcut: string;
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
