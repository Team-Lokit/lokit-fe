'use client';

import type { PickImageSource } from '@repo/webview-bridge';
import Modal from '@/components/popup/modal/Modal';
import TextButton from '@/components/buttons/textButton/TextButton';
import { openAppSettingsFromBridge } from '@/utils/bridge/openAppSettingsFromBridge';
import * as S from './PhotoPermissionModal.styles';

interface PhotoPermissionModalProps {
  /** 권한이 거부된 사진 출처. null이면 닫힌 상태 */
  source: PickImageSource | null;
  onClose: () => void;
}

const COPY: Record<PickImageSource, { title: string; description: string }> = {
  library: {
    title: '사진 접근 권한이 필요해요',
    description: '사진을 올리려면\n설정에서 사진 접근을 허용해 주세요.',
  },
  // 촬영한 사진을 앨범에도 저장하므로 카메라와 사진 권한이 모두 필요하다
  camera: {
    title: '카메라 권한이 필요해요',
    description: '사진을 찍어 올리려면\n설정에서 카메라와 사진 접근을 허용해 주세요.',
  },
};

const PhotoPermissionModal = ({ source, onClose }: PhotoPermissionModalProps) => {
  if (!source) return null;

  const { title, description } = COPY[source];

  const handleOpenSettings = () => {
    void openAppSettingsFromBridge();
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <Modal.Content>
        <S.TextWrapper>
          <S.Title>{title}</S.Title>
          <S.Description>{description}</S.Description>
        </S.TextWrapper>
        <Modal.Footer>
          <TextButton text="닫기" onClick={onClose} style={{ flex: 1 }} />
          <TextButton
            text="설정으로 이동"
            variant="primary"
            onClick={handleOpenSettings}
            style={{ flex: 1 }}
          />
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
};

export default PhotoPermissionModal;
