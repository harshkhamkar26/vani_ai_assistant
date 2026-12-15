export {
  DEFAULT_SENSITIVE_DOMAINS,
  isDefaultSensitiveHost,
  isSensitiveField,
} from './privacy';
export {
  inferContextFromHost,
  suggestActionForText,
  type SmartActionHint,
} from './contextInference';
export {
  ADAPTER_REGISTRY,
  GoogleDocsFallbackAdapter,
  RichSiteAdapter,
  StandardInputAdapter,
  UndoRedoManager,
  buildSocialDeepLink,
  readIncomingContextFromHost,
  resolveEditorAdapter,
  type EditorAdapter,
  type ReplaceResult,
  type SocialDeepLinkChannel,
} from './adapters';
