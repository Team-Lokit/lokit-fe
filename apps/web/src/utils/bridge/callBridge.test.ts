import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIDGE_MESSAGE_TYPES, type BridgeResponse } from '@repo/webview-bridge';
import { BridgeError, callBridge, isPermissionDeniedError } from './callBridge';

type Callback = (response: BridgeResponse) => void;

let registered: Callback | undefined;

beforeEach(() => {
  registered = undefined;
  window.__lokitBridge = {
    register: (_id: string, cb: Callback) => {
      registered = cb;
    },
  } as never;
  window.ReactNativeWebView = { postMessage: vi.fn() } as never;
});

afterEach(() => {
  delete window.__lokitBridge;
  delete window.ReactNativeWebView;
});

const respond = (response: Partial<BridgeResponse>) =>
  registered?.({
    type: BRIDGE_MESSAGE_TYPES.PICK_IMAGE_RESULT,
    requestId: 'r1',
    ...response,
  } as BridgeResponse);

const pick = () => callBridge({ type: BRIDGE_MESSAGE_TYPES.PICK_IMAGE });

describe('callBridge 에러 응답', () => {
  it('error 응답이면 errorCode를 담은 BridgeError로 reject한다', async () => {
    const promise = pick();
    respond({ status: 'error', error: 'permission', errorCode: 'permission' });

    const error = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BridgeError);
    expect((error as BridgeError).code).toBe('permission');
    expect((error as BridgeError).message).toBe('permission');
  });
});

describe('isPermissionDeniedError', () => {
  it('errorCode가 permission이면 true (새 앱)', () => {
    expect(isPermissionDeniedError(new BridgeError('denied', 'permission'))).toBe(true);
  });

  it('errorCode 없이 error가 permission이어도 true (errorCode를 보내지 않는 구버전 앱)', () => {
    expect(isPermissionDeniedError(new BridgeError('permission'))).toBe(true);
  });

  it('그 밖의 에러는 false', () => {
    expect(isPermissionDeniedError(new BridgeError('boom', 'others'))).toBe(false);
    expect(isPermissionDeniedError(new Error('permission'))).toBe(false);
    expect(isPermissionDeniedError('permission')).toBe(false);
  });
});
