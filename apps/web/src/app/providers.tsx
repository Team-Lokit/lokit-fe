'use client';

import createCache from '@emotion/cache';
import { CacheProvider, ThemeProvider } from '@emotion/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { PropsWithChildren, useEffect, useMemo, useState } from 'react';
import { useIsWebView } from '@/hooks/useIsWebView';
import { theme } from '@/theme';
import { EnableMockClient } from '@/mocks/EnableMockClient';
import GlobalStyles from '@/theme/globalStyles';
import {
  setAuthHeaderProvider,
  setErrorCaptureProvider,
  setRedirectOnUnauthorized,
} from '@repo/api-client';
import { captureApiError } from '@repo/sentry';
import { ToastProvider } from '@/components/toast';
import { PhotoProvider } from './photo/_contexts/PhotoContext';
import { PendingPhotosProvider } from '@/stores/pendingPhotos/PendingPhotosContext';
import { AuthProvider } from '@/stores/auth/AuthContext';
import { useInitAnalytics } from '@/hooks/analytics/useInitAnalytics';
import { useForegroundPushToast } from '@/hooks/useForegroundPushToast';
import { usePushClickNavigation } from '@/hooks/usePushClickNavigation';

/**
 * 백엔드 API 쿼리인지 쿼리 key의 첫 값으로 판단한다. 비로그인이면 이 쿼리들은 호출하지 않는다.
 *
 * 쿼리 key 이름 규칙
 * - 백엔드 API 쿼리 key는 `/photos/1`처럼 API 경로(`/`)로 시작한다. orval이 만드는 key가 이 형태다.
 *   (orval 설정에서 queryKey 생성 방식을 바꾸면 이 판단도 함께 바꿔야 한다)
 * - 직접 만드는 쿼리 key는 `/`로 시작하지 않게 짓는다. `/`로 시작하면 비로그인 시 호출되지 않는다.
 */
const isBackendApiQuery = (queryKey: readonly unknown[]) =>
  typeof queryKey[0] === 'string' && queryKey[0].startsWith('/');

export type AppProvidersProps = PropsWithChildren<{
  showDevtools?: boolean;
  enableMocking?: boolean;
  /** 토큰 쿠키 존재 여부. 비로그인이면 API를 호출하지 않고 둘러보기만 허용한다 */
  isLoggedIn?: boolean;
}>;

// useToast를 쓰는 훅이라 ToastProvider 안에서 실행한다
function ForegroundPushToastListener() {
  useForegroundPushToast();
  return null;
}

export function AppProviders({
  children,
  showDevtools = true,
  enableMocking = false,
  isLoggedIn = true,
}: AppProvidersProps) {
  // 자식의 첫 쿼리보다 먼저 적용돼야 해서 effect가 아닌 렌더 중에 설정한다 (같은 값을 다시 넣어도 무해)
  setRedirectOnUnauthorized(isLoggedIn);
  const isWebView = useIsWebView();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 30,
            refetchOnWindowFocus: false,
            retry: 1,
            // 비로그인 둘러보기 중에는 인증이 필요한 백엔드 API만 호출하지 않는다.
            // 지도 경계처럼 로그인과 무관한 쿼리(정적 파일 등)는 그대로 둔다.
            enabled: (query) => isLoggedIn || !isBackendApiQuery(query.queryKey),
          },
        },
      }),
  );

  const cache = useMemo(() => createCache({ key: 'web', prepend: true }), []);

  useEffect(() => {
    // 쿠키 기반 인증에서는 Authorization 헤더가 필요하지 않음
    // 모든 요청에서 브라우저가 자동으로 쿠키 전송
    setAuthHeaderProvider(null);
    setErrorCaptureProvider(captureApiError);

    return () => {
      setAuthHeaderProvider(null);
      setErrorCaptureProvider(null);
    };
  }, []);

  useInitAnalytics();
  usePushClickNavigation();

  // Kakao SDK 초기화
  useEffect(() => {
    const initKakao = () => {
      const kakao = window.Kakao;
      const javascriptKey = process.env.NEXT_PUBLIC_JAVASCRIPT_KEY;

      if (kakao && javascriptKey && !kakao.isInitialized()) {
        kakao.init(javascriptKey);
      }
    };

    if (window.Kakao) {
      initKakao();
    } else {
      const timer = setTimeout(initKakao, 100);
      return () => clearTimeout(timer);
    }
  }, []);

  const content = (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <GlobalStyles />
        <QueryClientProvider client={queryClient}>
          <AuthProvider isLoggedIn={isLoggedIn}>
            <PhotoProvider>
              <ToastProvider>
                <ForegroundPushToastListener />
                <PendingPhotosProvider>{children}</PendingPhotosProvider>
              </ToastProvider>
            </PhotoProvider>
          </AuthProvider>
          {/* 앱(WebView)에서는 플로팅 버튼이 하단 버튼을 가리고, 디버깅은 Safari/Chrome 인스펙터로 한다 */}
          {showDevtools && !isWebView ? (
            <ReactQueryDevtools initialIsOpen={false} />
          ) : null}
        </QueryClientProvider>
      </ThemeProvider>
    </CacheProvider>
  );

  return (
    <>
      {enableMocking && <EnableMockClient />}
      {content}
    </>
  );
}
