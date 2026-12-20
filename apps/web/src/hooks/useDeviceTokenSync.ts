import { useEffect } from 'react';
import { useRegisterDeviceToken } from '@repo/api-client';
import { getDeviceToken } from '@/utils/getDeviceToken';
import { useAuth } from '@/stores/auth/AuthContext';

/**
 * 홈 화면 진입 시 FCM 디바이스 토큰을 발급받아 백엔드에 등록한다.
 * - 로그인 직후와 앱 실행 시마다 호출해도 되며 멱등하다(백엔드 문서 기준).
 * - 토큰을 못 받으면(권한 거부, 미지원 브라우저 등) 그냥 아무 동작도 하지 않는다.
 * - 비로그인 둘러보기 중에는 등록할 계정이 없으므로 건너뛴다.
 */
export const useDeviceTokenSync = () => {
  const { isLoggedIn } = useAuth();
  const { mutate: registerDeviceToken } = useRegisterDeviceToken();

  useEffect(() => {
    if (!isLoggedIn) return;

    (async () => {
      const device = await getDeviceToken();
      if (!device) return;
      registerDeviceToken({ data: device });
    })();
  }, [isLoggedIn, registerDeviceToken]);
};
