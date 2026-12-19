'use client';

import { createContext, PropsWithChildren, useCallback, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { LOGIN_FROM_APP_PATH } from '@/app/login/constants';

interface AuthContextValue {
  /** 토큰 쿠키가 있는지 (서버 layout에서 판단해 내려준다) */
  isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = PropsWithChildren<{ isLoggedIn: boolean }>;

/**
 * 로그인 여부를 내려준다.
 * 로그인·로그아웃은 모두 페이지를 새로 불러오므로(OAuth 리다이렉트, window.location) 서버에서 한 번 판단한 값을 그대로 써도 어긋나지 않는다.
 */
export const AuthProvider = ({ isLoggedIn, children }: AuthProviderProps) => (
  <AuthContext.Provider value={{ isLoggedIn }}>{children}</AuthContext.Provider>
);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth는 AuthProvider 안에서 사용해야 합니다.');
  }
  return context;
};

/**
 * 로그인이 필요한 동작을 감싼다. 비로그인이면 동작 대신 로그인 화면으로 보낸다.
 */
export const useRequireLogin = () => {
  const { isLoggedIn } = useAuth();
  const router = useRouter();

  return useCallback(
    (action: () => void) => {
      if (isLoggedIn) {
        action();
        return;
      }
      router.push(LOGIN_FROM_APP_PATH);
    },
    [isLoggedIn, router],
  );
};
