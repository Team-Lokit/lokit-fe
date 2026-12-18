// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { ACCESS_TOKEN_COOKIE, COUPLE_STATUS_COOKIE } from '@/constants/cookie';
import { COUPLE_STATUS } from '@/constants/coupleStatus';

const BASE_URL = 'https://lokit.test';

const createRequest = (pathname: string, cookies: Record<string, string> = {}) => {
  const request = new NextRequest(new URL(pathname, BASE_URL));
  Object.entries(cookies).forEach(([name, value]) => request.cookies.set(name, value));
  return request;
};

const redirectPath = (response: Response) => {
  const location = response.headers.get('location');
  return location ? new URL(location).pathname : null;
};

describe('middleware: 비로그인 둘러보기', () => {
  it('비로그인이어도 메인(/)은 그대로 보여준다', () => {
    const response = middleware(createRequest('/'));
    expect(redirectPath(response)).toBeNull();
  });

  it('비로그인이어도 로그인 화면은 그대로 보여준다', () => {
    const response = middleware(createRequest('/login'));
    expect(redirectPath(response)).toBeNull();
  });

  it.each(['/notifications', '/mypage', '/photo/add', '/album/1'])(
    '비로그인으로 로그인이 필요한 화면(%s)에 들어오면 로그인으로 보낸다',
    (pathname) => {
      const response = middleware(createRequest(pathname));
      expect(redirectPath(response)).toBe('/login');
    },
  );

  it('로그인한 유저가 로그인 화면에 들어오면 메인으로 보낸다', () => {
    const response = middleware(
      createRequest('/login', {
        [ACCESS_TOKEN_COOKIE]: 'token',
        [COUPLE_STATUS_COOKIE]: COUPLE_STATUS.COUPLED,
      }),
    );
    expect(redirectPath(response)).toBe('/');
  });
});
