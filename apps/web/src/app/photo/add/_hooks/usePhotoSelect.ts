'use client';

import { useCallback, useRef, useState } from 'react';
import { PICK_IMAGE_ERROR_CODES, type PickImageSource } from '@repo/webview-bridge';
import type { PhotoLocation, SelectedPhoto } from '../_types/photo';
import { fileToSelectedPhoto } from '../_utils/fileToSelectedPhoto';
import { ALLOWED_IMAGE_MIME_TYPES, isAllowedImageType } from '@/constants/image';
import { useToast } from '@/components/toast';
import { BridgeError, isPermissionDeniedError } from '@/utils/bridge/callBridge';
import { requestImageFromBridge } from '@/utils/bridge/requestImageFromBridge';
import { checkIsInWebView } from '@/utils/environment';

interface UsePhotoSelectOptions {
  onPhotosSelected?: (photos: SelectedPhoto[]) => void;
}

interface UsePhotoSelectReturn {
  /** 로딩 중 여부 */
  isLoading: boolean;
  /** 갤러리에서 사진 선택 */
  selectPhotosFromLibrary: () => void;
  /** 카메라로 사진 촬영 */
  selectPhotosFromCamera: () => void;
  /**
   * 권한이 거부되어 안내가 필요한 사진 출처. 안내할 게 없으면 null
   * - 'library': 사진 권한, 'camera': 카메라(+사진 저장) 권한
   */
  permissionDeniedSource: PickImageSource | null;
  /** 권한 안내 모달 닫기 */
  closePermissionModal: () => void;
}

const getPickErrorMessage = (error: unknown): string =>
  error instanceof BridgeError && error.code === PICK_IMAGE_ERROR_CODES.CAMERA_UNAVAILABLE
    ? '카메라를 사용할 수 없어요'
    : '사진을 불러오지 못했어요';

export const usePhotoSelect = (options?: UsePhotoSelectOptions): UsePhotoSelectReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [permissionDeniedSource, setPermissionDeniedSource] =
    useState<PickImageSource | null>(null);
  const { showToast } = useToast();
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const processFiles = useCallback(
    async (items: Array<{ file: File; location?: PhotoLocation; takenAt?: string }>) => {
      const validItems = items.filter((item) => isAllowedImageType(item.file));
      const photoPromises = validItems.map((item) =>
        fileToSelectedPhoto(item.file, item.location, item.takenAt),
      );
      const results = await Promise.all(photoPromises);
      const newPhotos = results.filter((photo): photo is SelectedPhoto => photo !== null);

      optionsRef.current?.onPhotosSelected?.(newPhotos);
    },
    [],
  );

  const selectPhotosFromBridge = useCallback(
    async (source: PickImageSource) => {
      setIsLoading(true);
      try {
        const picked = await requestImageFromBridge({ source, selectionLimit: 1 });
        if (!picked || picked.length === 0) return;
        await processFiles(
          picked.map((p) => ({ file: p.file, location: p.location, takenAt: p.takenAt })),
        );
      } catch (error) {
        // 실패를 삼키면 사용자는 버튼을 눌러도 아무 반응이 없다고 느끼고 이탈한다
        if (isPermissionDeniedError(error)) {
          setPermissionDeniedSource(source);
        } else {
          showToast(getPickErrorMessage(error));
        }
      } finally {
        setIsLoading(false);
      }
    },
    [processFiles, showToast],
  );

  const closePermissionModal = useCallback(() => setPermissionDeniedSource(null), []);

  const selectPhotosFromInput = useCallback(
    (source: PickImageSource) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = ALLOWED_IMAGE_MIME_TYPES.join(',');
      input.multiple = false;
      if (source === 'camera') {
        // 모바일 웹 브라우저에서 후면 카메라로 촬영 모드 유도 (지원하지 않으면 일반 파일 선택으로 폴백)
        input.capture = 'environment';
      }
      input.style.display = 'none';
      document.body.appendChild(input);

      const cleanup = () => {
        document.body.removeChild(input);
      };

      input.onchange = async (e) => {
        const files = (e.target as HTMLInputElement).files;
        if (!files || files.length === 0) {
          cleanup();
          return;
        }

        setIsLoading(true);
        try {
          // 웹에서는 위치 정보를 별도로 넘기지 않는다. File 자체의 EXIF에서 위치 정보를 뽑기 때문이다.
          await processFiles(Array.from(files).map((file) => ({ file })));
        } finally {
          setIsLoading(false);
          cleanup();
        }
      };

      input.oncancel = cleanup;

      input.click();
    },
    [processFiles],
  );

  const selectPhotos = useCallback(
    (source: PickImageSource) => {
      if (checkIsInWebView()) {
        void selectPhotosFromBridge(source);
      } else {
        selectPhotosFromInput(source);
      }
    },
    [selectPhotosFromBridge, selectPhotosFromInput],
  );

  const selectPhotosFromLibrary = useCallback(
    () => selectPhotos('library'),
    [selectPhotos],
  );
  const selectPhotosFromCamera = useCallback(
    () => selectPhotos('camera'),
    [selectPhotos],
  );

  return {
    isLoading,
    selectPhotosFromLibrary,
    selectPhotosFromCamera,
    permissionDeniedSource,
    closePermissionModal,
  };
};
