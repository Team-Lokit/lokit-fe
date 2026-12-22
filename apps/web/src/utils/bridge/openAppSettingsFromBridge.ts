import {
  BRIDGE_MESSAGE_TYPES,
  type OpenNotificationSettingsResponse,
} from '@repo/webview-bridge';
import { callBridge } from './callBridge';

/**
 * 네이티브 브리지를 통해 기기 설정의 로킷 앱 화면을 연다 (사진·카메라·알림 권한이 모두 여기 있다).
 * - OPEN_NOTIFICATION_SETTINGS는 이름과 달리 네이티브에서 openSettings()로 앱 설정 화면 전체를 연다.
 *   새 메시지 타입을 만들면 이미 배포된 앱이 응답하지 않으므로 기존 메시지를 재사용한다.
 * - 브리지가 없는 환경(순수 웹)에서는 아무 동작도 하지 않는다.
 */
export const openAppSettingsFromBridge = async (): Promise<void> => {
  try {
    await callBridge<OpenNotificationSettingsResponse>({
      type: BRIDGE_MESSAGE_TYPES.OPEN_NOTIFICATION_SETTINGS,
    });
  } catch {
    // 브리지 미가용(순수 웹) - 무시
  }
};
