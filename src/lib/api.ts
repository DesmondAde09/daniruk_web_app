import { getAuthToken, setAuthToken } from '@/lib/session';

export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://api.danirukexchange.com/api/v1'
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

async function parseResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(response.status, 'The server returned an invalid response.');
  }
}

function errorMessage(data: unknown, status: number): string {
  if (typeof data === 'object' && data !== null && 'error' in data) {
    const envelope = (data as { error?: unknown }).error;
    if (typeof envelope === 'object' && envelope !== null && 'message' in envelope) {
      const message = (envelope as { message?: unknown }).message;
      if (typeof message === 'string') return message;
    }
  }
  return `Request failed (${status}).`;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options;
  const token = auth ? getAuthToken() : null;
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !multipart ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: multipart ? body : JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Unable to connect. Check your internet connection and try again.');
  }

  let data: unknown;
  try {
    data = await parseResponse(response);
  } catch (error) {
    if (auth && response.status === 401 && getAuthToken() === token) {
      setAuthToken(null);
      window.dispatchEvent(new Event('daniruk:unauthorized'));
    }
    throw error;
  }
  if (!response.ok) {
    if (auth && response.status === 401 && getAuthToken() === token) {
      setAuthToken(null);
      window.dispatchEvent(new Event('daniruk:unauthorized'));
    }
    throw new ApiError(response.status, errorMessage(data, response.status));
  }
  return data as T;
}

export function queryString(
  values: Record<string, string | number | boolean | null | undefined>,
): string {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}
