import type {
  ApiErrorPayload,
  AuthSession,
  BridgeWebhookRequest,
  BridgeWebhookResponse,
  LocalSuggestRequest,
  LocalSuggestResponse,
  SitePermission,
  SummarizeRequest,
  SummarizeResponse,
  TransformRequest,
  TransformResponse,
  UserPreferences,
} from '../shared-types/index';

export class VaniApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.user_message);
    this.status = status;
    this.code = payload.code;
    this.retryable = payload.retryable;
  }
}

export interface VaniClientOptions {
  baseUrl: string;
  getToken?: () => string | null | Promise<string | null>;
  timeoutMs?: number;
}

export class VaniClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null | Promise<string | null>;
  private readonly timeoutMs: number;
  private readonly cache = new Map<string, { expiresAt: number; data: TransformResponse }>();
  private activeTransformController: AbortController | null = null;

  constructor(options: VaniClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.getToken = options.getToken;
    this.timeoutMs = options.timeoutMs ?? 12000;
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    externalSignal?: AbortSignal
  ): Promise<T> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new VaniApiError(0, {
        code: 'OFFLINE',
        user_message: 'You appear to be offline. Your original text is untouched.',
        retryable: true,
      });
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const token = this.getToken ? await this.getToken() : null;
      const headers = new Headers(init.headers);
      headers.set('Content-Type', 'application/json');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = body?.detail || body;
        throw new VaniApiError(res.status, {
          code: detail?.code || `HTTP_${res.status}`,
          user_message:
            detail?.user_message ||
            'Something went wrong while refining your message. Please try again.',
          retryable: detail?.retryable ?? res.status >= 500,
        });
      }
      return body as T;
    } catch (err) {
      if (err instanceof VaniApiError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new VaniApiError(499, {
          code: externalSignal?.aborted ? 'CANCELLED' : 'TIMEOUT',
          user_message: externalSignal?.aborted
            ? 'Superseded by newer typing.'
            : 'The writing helper took too long to respond. Please try again.',
          retryable: true,
        });
      }
      throw new VaniApiError(0, {
        code: 'NETWORK_ERROR',
        user_message: 'Could not reach the writing helper. Check your connection and try again.',
        retryable: true,
      });
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private cacheKey(payload: TransformRequest): string {
    return JSON.stringify([
      payload.text.trim(),
      payload.action,
      payload.outcome || '',
      payload.context,
      payload.target_language || 'auto',
      payload.generation_mode || 'standard',
      payload.style_preference || 'balanced',
      payload.custom_instruction || '',
    ]);
  }

  async transform(payload: TransformRequest, opts?: { cancelPrevious?: boolean }): Promise<TransformResponse> {
    const key = this.cacheKey(payload);
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.data, cache_hit: true, latency_ms: 1 };
    }

    if (opts?.cancelPrevious !== false && this.activeTransformController) {
      this.activeTransformController.abort();
    }
    const controller = new AbortController();
    this.activeTransformController = controller;

    const data = await this.request<TransformResponse>(
      '/v1/transform',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      controller.signal
    );

    if (this.cache.size >= 64) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, { expiresAt: Date.now() + 5 * 60 * 1000, data });
    return data;
  }

  suggestLocal(payload: LocalSuggestRequest): Promise<LocalSuggestResponse> {
    return this.request<LocalSuggestResponse>('/v1/suggest/local', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async transformStream(
    payload: TransformRequest,
    callbacks: {
      onMeta?: (meta: LocalSuggestResponse) => void;
      onChunk?: (text: string) => void;
    }
  ): Promise<TransformResponse> {
    if (this.activeTransformController) this.activeTransformController.abort();
    const controller = new AbortController();
    this.activeTransformController = controller;

    const token = this.getToken ? await this.getToken() : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${this.baseUrl}/v1/transform/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok || !res.body) {
      return this.transform(payload, { cancelPrevious: false });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let finalResponse: TransformResponse | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        const eventLine = block.split('\n').find((l) => l.startsWith('event: '));
        const dataLine = block.split('\n').find((l) => l.startsWith('data: '));
        if (!eventLine || !dataLine) continue;
        const evName = eventLine.slice(7).trim();
        const data = JSON.parse(dataLine.slice(6));
        if (evName === 'meta') callbacks.onMeta?.(data as LocalSuggestResponse);
        else if (evName === 'chunk') {
          accumulated = accumulated ? `${accumulated} ${data.text}` : String(data.text);
          callbacks.onChunk?.(accumulated);
        } else if (evName === 'done') {
          finalResponse = data as TransformResponse;
        }
      }
    }
    return finalResponse ?? this.transform(payload, { cancelPrevious: false });
  }

  register(email: string, password: string, displayName: string): Promise<AuthSession> {
    return this.request<AuthSession>('/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, display_name: displayName }),
    });
  }

  login(email: string, password: string): Promise<AuthSession> {
    return this.request<AuthSession>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  getPreferences(): Promise<UserPreferences> {
    return this.request<UserPreferences>('/v1/preferences', { method: 'GET' });
  }

  updatePreferences(prefs: UserPreferences): Promise<UserPreferences> {
    return this.request<UserPreferences>('/v1/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  }

  listSitePermissions(): Promise<{ sites: SitePermission[] }> {
    return this.request<{ sites: SitePermission[] }>('/v1/sites', { method: 'GET' });
  }

  setSitePermission(domain: string, status: 'allowed' | 'blocked'): Promise<SitePermission> {
    return this.request<SitePermission>('/v1/sites', {
      method: 'PUT',
      body: JSON.stringify({ domain, status }),
    });
  }

  deleteUserData(): Promise<{ deleted: boolean; message: string }> {
    return this.request<{ deleted: boolean; message: string }>('/v1/user/data', {
      method: 'DELETE',
    });
  }

  health(): Promise<{ status: string; provider: string }> {
    return this.request<{ status: string; provider: string }>('/v1/health', { method: 'GET' });
  }

  bridgeReply(payload: BridgeWebhookRequest): Promise<BridgeWebhookResponse> {
    return this.request<BridgeWebhookResponse>(`/v1/bridge/webhook/${payload.channel}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  summarize(payload: SummarizeRequest): Promise<SummarizeResponse> {
    return this.request<SummarizeResponse>('/v1/summarize', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}
