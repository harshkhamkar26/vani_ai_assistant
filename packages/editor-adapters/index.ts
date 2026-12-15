export {
  DEFAULT_SENSITIVE_DOMAINS,
  isDefaultSensitiveHost,
  isSensitiveField,
} from './privacy';
export { inferContextFromHost } from './contextInference';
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
