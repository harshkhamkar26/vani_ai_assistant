import type {
  ApiErrorPayload,
  AuthSession,
  BridgeWebhookRequest,
  BridgeWebhookResponse,
  SitePermission,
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

  constructor(options: VaniClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.getToken = options.getToken;
    this.timeoutMs = options.timeoutMs ?? 12000;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new VaniApiError(0, {
        code: 'OFFLINE',
        user_message: 'You appear to be offline. Your original text is untouched.',
        retryable: true,
      });
    }

    const controller = new AbortController();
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
        throw new VaniApiError(504, {
          code: 'TIMEOUT',
          user_message: 'The writing helper took too long to respond. Please try again.',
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
    }
  }

  transform(payload: TransformRequest): Promise<TransformResponse> {
    return this.request<TransformResponse>('/v1/transform', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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
}
