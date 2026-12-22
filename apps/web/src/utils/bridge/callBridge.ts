import {
  PICK_IMAGE_ERROR_CODES,
  type BridgeRequest,
  type BridgeResponse,
} from '@repo/webview-bridge';

/**
 * 네이티브가 error 응답을 보냈을 때 reject되는 에러.
 * - message: 사람이 읽는 메시지 (response.error)
 * - code: 에러 종류 (response.errorCode). 구버전 앱은 보내지 않을 수 있다.
 */
export class BridgeError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'BridgeError';
    this.code = code;
  }
}

/**
 * 네이티브가 권한 거부(카메라/사진)로 실패했는지 판단한다.
 * - 새 앱: errorCode === 'permission'
 * - errorCode를 보내지 않는 구버전 앱: error 메시지 자체가 'permission'으로 온다
 */
export const isPermissionDeniedError = (error: unknown): boolean =>
  error instanceof BridgeError &&
  (error.code === PICK_IMAGE_ERROR_CODES.PERMISSION ||
    error.message === PICK_IMAGE_ERROR_CODES.PERMISSION);

const generateRequestId = (): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

/**
 * BridgeRequest의 각 변종에서 requestId만 떼어낸 union.
 * - 분배 조건부 타입(`T extends unknown ? ... : never`)을 써야 union이 보존됨
 *   (그냥 Omit<BridgeRequest, 'requestId'>는 union을 평탄화시킴)
 */
type CallableRequest = BridgeRequest extends infer T
  ? T extends BridgeRequest
    ? Omit<T, 'requestId'>
    : never
  : never;

/**
 * 네이티브 브리지 호출 공통 도우미.
 * - WebView 환경에서만 호출해야 함 (bridge 미가용 시 reject)
 * - requestId 생성 + register + postMessage를 한번에 처리
 * - 응답 status에 따라 자동 분기:
 *   - 'success' → resolve(response)
 *   - 'cancelled' → resolve(null)
 *   - 'error' → reject(BridgeError)
 */
export const callBridge = <Res extends BridgeResponse>(
  request: CallableRequest,
): Promise<Res | null> => {
  const bridge = window.__lokitBridge;
  const rnWebView = window.ReactNativeWebView;
  if (!bridge || !rnWebView) {
    return Promise.reject(new Error('Bridge not available'));
  }

  const requestId = generateRequestId();

  return new Promise((resolve, reject) => {
    bridge.register(requestId, (response) => {
      if (response.status === 'cancelled') {
        resolve(null);
        return;
      }
      if (response.status === 'error') {
        reject(new BridgeError(response.error ?? 'Bridge error', response.errorCode));
        return;
      }
      resolve(response as Res);
    });

    rnWebView.postMessage(JSON.stringify({ ...request, requestId }));
  });
};
