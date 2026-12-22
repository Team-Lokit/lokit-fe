import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const showToast = vi.fn();
vi.mock('@/components/toast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@/utils/environment', () => ({ checkIsInWebView: () => true }));
vi.mock('@/utils/bridge/requestImageFromBridge', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/bridge/requestImageFromBridge')>()),
  requestImageFromBridge: vi.fn(),
}));

import { BridgeError } from '@/utils/bridge/callBridge';
import { requestImageFromBridge } from '@/utils/bridge/requestImageFromBridge';
import { usePhotoSelect } from './usePhotoSelect';

const mockRequest = vi.mocked(requestImageFromBridge);

describe('usePhotoSelect - 앱에서 사진 선택 실패 처리', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('갤러리 권한이 거부되면 권한 안내 모달을 연다 (토스트 아님)', async () => {
    mockRequest.mockRejectedValue(new BridgeError('permission', 'permission'));
    const { result } = renderHook(() => usePhotoSelect());

    act(() => result.current.selectPhotosFromLibrary());

    await waitFor(() => expect(result.current.permissionDeniedSource).toBe('library'));
    expect(showToast).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });

  it('카메라 권한이 거부되면 카메라 권한 안내 모달을 연다', async () => {
    mockRequest.mockRejectedValue(new BridgeError('permission'));
    const { result } = renderHook(() => usePhotoSelect());

    act(() => result.current.selectPhotosFromCamera());

    await waitFor(() => expect(result.current.permissionDeniedSource).toBe('camera'));
  });

  it('모달을 닫으면 권한 안내 상태가 초기화된다', async () => {
    mockRequest.mockRejectedValue(new BridgeError('permission', 'permission'));
    const { result } = renderHook(() => usePhotoSelect());

    act(() => result.current.selectPhotosFromLibrary());
    await waitFor(() => expect(result.current.permissionDeniedSource).toBe('library'));

    act(() => result.current.closePermissionModal());
    expect(result.current.permissionDeniedSource).toBeNull();
  });

  it('그 밖의 에러는 토스트로 알린다', async () => {
    mockRequest.mockRejectedValue(new BridgeError('boom', 'others'));
    const { result } = renderHook(() => usePhotoSelect());

    act(() => result.current.selectPhotosFromLibrary());

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith('사진을 불러오지 못했어요'),
    );
    expect(result.current.permissionDeniedSource).toBeNull();
  });

  it('카메라를 쓸 수 없으면 카메라 안내 토스트를 띄운다', async () => {
    mockRequest.mockRejectedValue(
      new BridgeError('camera_unavailable', 'camera_unavailable'),
    );
    const { result } = renderHook(() => usePhotoSelect());

    act(() => result.current.selectPhotosFromCamera());

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith('카메라를 사용할 수 없어요'),
    );
  });

  it('사용자가 취소하면 아무것도 띄우지 않는다', async () => {
    mockRequest.mockResolvedValue(null);
    const onPhotosSelected = vi.fn();
    const { result } = renderHook(() => usePhotoSelect({ onPhotosSelected }));

    act(() => result.current.selectPhotosFromLibrary());

    await waitFor(() => expect(mockRequest).toHaveBeenCalled());
    expect(showToast).not.toHaveBeenCalled();
    expect(result.current.permissionDeniedSource).toBeNull();
    expect(onPhotosSelected).not.toHaveBeenCalled();
  });
});
