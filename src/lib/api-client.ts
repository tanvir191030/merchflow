import type { ApiResponse, ErrorCode } from '@/types/api';

export class ApiClientError extends Error {
  constructor(
    public code: ErrorCode | 'NETWORK',
    message: string,
    public details?: unknown,
    public status?: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiFetchResult<T> {
  data: T;
  notice?: string;
}

export async function apiFetchWithNotice<T>(
  url: string,
  init?: RequestInit,
): Promise<ApiFetchResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        ...(init?.body && !(init.body instanceof FormData)
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...init?.headers,
      },
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : '';
    const friendly =
      !raw || /failed to fetch|load failed|networkerror/i.test(raw)
        ? 'Unable to reach server — please check your connection and retry.'
        : raw;
    throw new ApiClientError('NETWORK', friendly);
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      'INTERNAL',
      `Unexpected server response (HTTP ${res.status})`,
      undefined,
      res.status,
    );
  }

  if (!body.ok) {
    throw new ApiClientError(
      body.error.code,
      body.error.message,
      body.error.details,
      res.status,
    );
  }

  return { data: body.data, notice: body.notice };
}

export async function apiFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const { data } = await apiFetchWithNotice<T>(url, init);
  return data;
}
