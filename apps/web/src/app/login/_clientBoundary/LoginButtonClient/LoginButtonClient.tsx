'use client';

import * as S from './LoginButtonClient.styles';
import AppleIcon from '@/assets/images/apple.svg';
import KakaoIcon from '@/assets/images/kakao.svg';
import { API_URL } from '@/constants/apiUrl';
import { useIsIOS } from '@/hooks/useIsIOS';
import type { LoginMethod } from '@/lib/analytics/events';
import { checkIsInWebView } from '@/utils/environment';

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
const LOGIN_PENDING_KEY = 'lokit:loginPending';

function markLoginPending(method: LoginMethod) {
  try {
    sessionStorage.setItem(LOGIN_PENDING_KEY, method);
  } catch {
    // ignore
  }
}

export default function LoginButtonClient() {
  const isIOS = useIsIOS();

  const handleKakaoLogin = () => {
    markLoginPending('kakao');

    // 카카오 SDK 로 인가를 요청하면 모바일(앱 웹뷰 포함)에서 카카오톡으로 바로 로그인한다.
    // 인가 코드는 지금처럼 백엔드 콜백이 받고, state 에 넣은 주소로 돌려보낸다.
    // (백엔드 /auth/kakao 도 state 에 돌아갈 프론트 주소만 넣는다)
    // 예전 앱은 카카오톡 앱 링크를 열지 못해 로그인이 막히므로 SDK 를 쓰지 않는다.
    const canOpenKakaoTalk =
      !checkIsInWebView() || !!window.__BRIDGE__?.supportsKakaoTalkLogin;
    const kakao = window.Kakao;
    if (canOpenKakaoTalk && kakao?.isInitialized()) {
      kakao.Auth.authorize({
        redirectUri: `${apiBaseUrl}${API_URL.AUTH.KAKAO_CALLBACK}`,
        state: encodeURIComponent(window.location.origin),
      });
      return;
    }

    // 예전 앱이거나 SDK 를 못 불러왔으면 기존처럼 카카오 로그인 웹페이지로 이동
    window.location.href = `${apiBaseUrl}${API_URL.AUTH.KAKAO}`;
  };

  const handleAppleLogin = () => {
    markLoginPending('apple');
    window.location.href = `${apiBaseUrl}${API_URL.AUTH.APPLE}`;
  };

  return (
    <S.Wrapper>
      <S.KakaoButton onClick={handleKakaoLogin}>
        <KakaoIcon width={16} height={16} />
        <span>카카오로 계속하기</span>
      </S.KakaoButton>

      {isIOS && (
        <S.AppleButton onClick={handleAppleLogin}>
          <AppleIcon width={16} height={16} />
          <span>Apple로 계속하기</span>
        </S.AppleButton>
      )}
    </S.Wrapper>
  );
}
