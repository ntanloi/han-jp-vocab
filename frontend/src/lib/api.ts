export interface HealthResponse {
  status: 'UP' | 'DOWN';
  database: 'UP' | 'DOWN';
  service: string;
  timestamp: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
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
