'use client';

import { useRouter } from 'next/navigation';
import { BackHeader } from '@/components/header';
import { ROUTES } from '@/constants/routes';

/**
 * 로그인 화면 뒤로가기는 메인(둘러보기)으로 보낸다.
 * 로그아웃 직후나 주소로 바로 들어온 경우 이전 기록이 없거나 로그인 전용 화면이라, 브라우저 뒤로가기 대신 홈으로 고정한다.
 */
export default function LoginHeaderClient() {
  const router = useRouter();

  return <BackHeader onClickBack={() => router.replace(ROUTES.HOME)} />;
}
