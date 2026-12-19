'use client';

import { useRouter } from 'next/navigation';
import { BackHeader } from '@/components/header';
import { ROUTES } from '@/constants/routes';
import { LOGIN_FROM_APP, LOGIN_FROM_PARAM } from '../../constants';

/**
 * 앱 안에서 이동해 왔으면 이전 화면으로 돌아가고, 그 외에는 메인(둘러보기)으로 replace한다.
 * 리다이렉트(미들웨어)·로그아웃·주소 직접 진입은 이전 기록이 없거나 보호 페이지라 back하면 다시 로그인으로 돌아오므로 홈으로 고정한다.
 * history 개수만으로는 바로 앞 화면이 앱 화면인지 알 수 없어 진입 경로를 쿼리로 표시한다.
 */
export default function LoginHeaderClient() {
  const router = useRouter();

  const handleBack = () => {
    const from = new URLSearchParams(window.location.search).get(LOGIN_FROM_PARAM);
    if (from === LOGIN_FROM_APP && window.history.length > 1) {
      router.back();
      return;
    }
    router.replace(ROUTES.HOME);
  };

  return <BackHeader onClickBack={handleBack} />;
}
