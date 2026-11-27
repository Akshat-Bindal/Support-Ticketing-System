const BASE = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000';

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

interface Options { method?: string; body?: unknown }

async function request<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const token = localStorage.getItem('token');
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the API running?', 0);
  }

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    let message = json.message || 'Something went wrong';
    if (json.errors && typeof json.errors === 'object') {
      const details = Object.entries(json.errors as Record<string, string[] | string>)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
        .join(' · ');
      if (details) message += ` (${details})`;
    }
    throw new ApiError(message, res.status);
  }
  return json as T;
}

export const api = {
  get: <T,>(p: string) => request<T>(p),
  post: <T,>(p: string, body?: unknown) => request<T>(p, { method: 'POST', body: body ?? {} }),
  put: <T,>(p: string, body?: unknown) => request<T>(p, { method: 'PUT', body }),
  patch: <T,>(p: string, body?: unknown) => request<T>(p, { method: 'PATCH', body: body ?? {} }),
  del: <T,>(p: string) => request<T>(p, { method: 'DELETE' }),
};
