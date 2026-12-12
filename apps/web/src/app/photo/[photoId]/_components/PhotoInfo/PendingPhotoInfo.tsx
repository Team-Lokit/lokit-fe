import Chip from '@/components/buttons/chip/Chip';
import { formatPhotoDate } from '@/app/photo/[photoId]/utils/formatPhotoDate';
import PhotoMemo from './PhotoMemo';
import * as S from './PhotoInfo.styles';

interface PendingPhotoInfoProps {
  description?: string;
  takenAt?: string;
}

/** 업로드 중인 사진의 하단 정보. 서버 정보가 없어 메모와 촬영일만 보여준다. */
const PendingPhotoInfo = ({ description, takenAt }: PendingPhotoInfoProps) => (
  <>
    <S.ContainerA>{description && <PhotoMemo text={description} />}</S.ContainerA>
    <S.ContainerB>
      <Chip text={formatPhotoDate(takenAt)} size="small" />
    </S.ContainerB>
  </>
);

export default PendingPhotoInfo;
