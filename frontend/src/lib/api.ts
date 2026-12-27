export interface HealthResponse {
  status: 'UP' | 'DOWN';
  database: 'UP' | 'DOWN';
  service: string;
  timestamp: string;
}

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
}

interface ApiErrorPayload {
  status?: number;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(buildApiUrl(path), {
    ...init,
    credentials: 'include',
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as ApiErrorPayload;
      throw new ApiError(
        response.status,
        payload.message ?? `Yêu cầu thất bại (HTTP ${response.status}).`,
        payload.fieldErrors ?? {},
      );
    }
    throw new ApiError(response.status, `Không thể kết nối máy chủ (HTTP ${response.status}).`);
  }

  if (!isJson) {
    throw new ApiError(
      response.status,
      'Phản hồi không hợp lệ (hãy kiểm tra lại cấu hình proxy /api).',
    );
  }

  return (await response.json()) as T;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(buildApiUrl('/api/health'), {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const payload = (await response.json()) as Partial<HealthResponse>;
      if (payload.database === 'DOWN') {
        throw new Error('Backend đang chạy nhưng chưa kết nối được cơ sở dữ liệu.');
      }
    }
    throw new Error(`Không thể kết nối máy chủ (HTTP ${response.status}).`);
  }

  if (!isJson) {
    throw new Error('Phản hồi không hợp lệ (hãy kiểm tra lại cấu hình proxy /api).');
  }

  return (await response.json()) as HealthResponse;
}

export async function fetchMe(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    return await requestJson<AuthUser>('/api/auth/me', { method: 'GET', signal });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export function loginUser(payload: LoginPayload): Promise<AuthUser> {
  return requestJson<AuthUser>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  return requestJson<AuthUser>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutUser(): Promise<void> {
  return requestJson<void>('/api/auth/logout', {
    method: 'POST',
  });
}
