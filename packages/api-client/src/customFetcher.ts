export type ApiErrorData = {
  errorCode: string;
  detail: string;
  instance: string;
  errors: Record<string, string> | null;
};

export type ApiErrorResponse = {
  code: number;
  message: string;
  data: ApiErrorData;
};

export class ApiError extends Error {
  code: number;
  errorCode: string;
  detail: string;
  instance: string;
  errors: Record<string, string> | null;
  data: ApiErrorData;

  constructor(response: ApiErrorResponse) {
    super(response.data.detail || response.message);
    this.name = 'ApiError';
    this.code = response.code;
    this.errorCode = response.data.errorCode;
    this.detail = response.data.detail;
    this.instance = response.data.instance;
    this.errors = response.data.errors;
    this.data = response.data;
  }
}

type FetcherConfig = {
  url: string;
  method: string;
  signal?: AbortSignal;
  headers?: HeadersInit;
  body?: unknown;
  data?: unknown;
  params?: Record<string, unknown>;
  pathParams?: Record<string, string | number>;
};

export type AuthHeaderProvider = (config: FetcherConfig) => string | undefined;
export type ErrorCaptureProvider = (error: ApiError) => void;

let authHeaderProvider: AuthHeaderProvider | null = null;
let errorCaptureProvider: ErrorCaptureProvider | null = null;

export const setAuthHeaderProvider = (provider: AuthHeaderProvider | null) => {
  authHeaderProvider = provider;
};

export const setErrorCaptureProvider = (provider: ErrorCaptureProvider | null) => {
  errorCaptureProvider = provider;
};

// 비로그인 둘러보기 중에는 401이 와도 로그인 화면으로 보내지 않는다.
// 로그인한 적 없는 유저가 메인을 보다가 튕기지 않도록, 앱이 로그인 여부에 맞춰 끈다.
let shouldRedirectOnUnauthorized = true;

export const setRedirectOnUnauthorized = (enabled: boolean) => {
  shouldRedirectOnUnauthorized = enabled;
};

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
};

const AUTH_LOGOUT_PATH = '/auth/logout';
const LOGIN_PATH = '/login';

let isRedirectingToLogin = false;

// 401은 refresh까지 만료됐다는 뜻이지만 accessToken/refreshToken 쿠키 자체는
// 브라우저에 그대로 남아있다. 그래서 리다이렉트 전에 로그아웃 API로 쿠키를 서버에서 확실히 만료시킨다.
function redirectToLogin(baseUrl: string) {
  if (isRedirectingToLogin) return;
  isRedirectingToLogin = true;

  fetch(joinUrl(AUTH_LOGOUT_PATH, baseUrl), {
    method: 'POST',
    credentials: 'include',
  })
    .catch(() => {
      // 로그아웃 요청이 실패해도 로그인 화면으로는 보내야 한다
    })
    .finally(() => {
      window.location.href = LOGIN_PATH;
    });
}

function resolveBaseUrl() {
  if (typeof process === 'undefined') {
    return '';
  }

  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    process.env.EXPO_PUBLIC_API_BASE_URL ??
    process.env.API_BASE_URL ??
    ''
  );
}

function joinUrl(url: string, baseUrl: string) {
  if (url.startsWith('http')) {
    return url;
  }

  if (!baseUrl) {
    return url;
  }

  const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;

  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Path parameter 치환: /users/{userId} → /users/123
 */
export function buildUrlWithPathParams(
  url: string,
  pathParams?: Record<string, string | number>,
): string {
  if (!pathParams || Object.keys(pathParams).length === 0) {
    return url;
  }

  let result = url;
  Object.entries(pathParams).forEach(([key, value]) => {
    const encodedValue = encodeURIComponent(String(value));
    // {paramName} 형식 치환 (모든 occurrence)
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), encodedValue);
    // :paramName 형식도 지원 (모든 occurrence)
    result = result.replace(new RegExp(`:${key}(?=/|$)`, 'g'), encodedValue);
  });

  return result;
}

/**
 * Query parameter 추가: /users → /users?page=1&limit=10
 */
export function buildUrlWithQueryParams(
  url: string,
  params?: Record<string, unknown>,
): string {
  if (!params || Object.keys(params).length === 0) {
    return url;
  }

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (typeof value === 'string') {
      searchParams.append(key, value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      searchParams.append(key, String(value));
    } else {
      searchParams.append(key, JSON.stringify(value));
    }
  });

  const queryString = searchParams.toString();
  if (!queryString) {
    return url;
  }

  return url.includes('?') ? `${url}&${queryString}` : `${url}?${queryString}`;
}

function mergeHeaders(...sources: (HeadersInit | undefined)[]): Headers {
  const merged = new Headers();

  for (const source of sources) {
    if (!source) continue;

    if (source instanceof Headers) {
      source.forEach((value, key) => merged.set(key, value));
    } else if (Array.isArray(source)) {
      source.forEach(([key, value]) => merged.set(key, value));
    } else {
      Object.entries(source).forEach(([key, value]) => merged.set(key, value));
    }
  }

  return merged;
}

export async function customFetcher<TResponse>(
  config: FetcherConfig,
  options: RequestInit = {},
): Promise<TResponse> {
  const baseUrl = resolveBaseUrl();
  const baseTargetUrl = joinUrl(config.url, baseUrl);
  const urlWithPath = buildUrlWithPathParams(baseTargetUrl, config.pathParams);
  const targetUrl = buildUrlWithQueryParams(urlWithPath, config.params);
  const body = config.body ?? config.data;
  // body 없는 요청에 Content-Type: application/json을 붙이면 CORS preflight(OPTIONS)가 발생한다.
  // preflight는 쿠키 없이 별도 커넥션으로 나가 왕복이 추가되므로 body가 있을 때만 붙인다.
  const { headers: optionHeaders, ...restOptions } = options;
  const headers = mergeHeaders(
    body ? DEFAULT_HEADERS : undefined,
    config.headers,
    optionHeaders,
  );

  // Authorization 헤더 설정 (authHeaderProvider 사용)
  if (!headers.has('Authorization')) {
    const authHeader = authHeaderProvider?.(config);
    if (authHeader) {
      headers.set('Authorization', authHeader);
    }
  }

  const response = await fetch(targetUrl, {
    method: config.method,
    body: body ? JSON.stringify(body) : undefined,
    signal: config.signal,
    credentials: 'include',
    ...restOptions,
    headers,
  });

  if (!response.ok) {
    // 백엔드는 모든 요청에서 쿠키를 보고 refresh가 살아있으면 토큰을 자동 재발급한다.
    // 따라서 클라이언트가 401을 받았다면 refresh까지 만료된 것이므로 로그인으로 보낸다.
    if (
      response.status === 401 &&
      typeof window !== 'undefined' &&
      shouldRedirectOnUnauthorized
    ) {
      redirectToLogin(baseUrl);
    }

    let errorResponse: ApiErrorResponse;
    try {
      errorResponse = (await response.json()) as ApiErrorResponse;
    } catch {
      errorResponse = {
        code: response.status,
        message: `Request failed with status ${response.status}`,
        data: {
          errorCode: '',
          detail: '',
          instance: '',
          errors: null,
        },
      };
    }
    const apiError = new ApiError(errorResponse);
    errorCaptureProvider?.(apiError);
    throw apiError;
  }

  if (response.status === 204) {
    return null as TResponse;
  }

  const json = (await response.json()) as Record<string, unknown>;

  if (json !== null && typeof json === 'object' && 'data' in json) {
    return json.data as TResponse;
  }

  return json as TResponse;
}
