import Chip from '@/components/buttons/chip/Chip';
import Skeleton from '@/components/common/skeleton/Skeleton';
import { formatPhotoDate } from '@/app/photo/[photoId]/utils/formatPhotoDate';
import * as S from './PhotoInfo.styles';

interface PhotoInfoFallbackProps {
  /** 목록 데이터로 이미 알고 있는 촬영일. 상세 정보를 받기 전에도 바로 보여준다. */
  takenAt?: string;
}

/** 사진 상세 하단 정보를 불러오는 동안 보여주는 스켈레톤 */
const PhotoInfoFallback = ({ takenAt }: PhotoInfoFallbackProps) => (
  <>
    <S.ContainerA>
      <S.UploaderInfo>
        <Skeleton width={28} height={28} borderRadius="50%" />
        <Skeleton width={48} height={14} borderRadius={4} />
      </S.UploaderInfo>
      <Skeleton width="60%" height={14} borderRadius={4} />
    </S.ContainerA>

    <S.ContainerB>
      <Chip text={formatPhotoDate(takenAt)} size="small" />
      <S.ChipSkeleton>
        <Skeleton width={96} height={31} borderRadius={99} />
      </S.ChipSkeleton>
      <S.ChipSkeleton>
        <Skeleton width={72} height={31} borderRadius={99} />
      </S.ChipSkeleton>
      <S.ChipSkeleton>
        <Skeleton width={44} height={31} borderRadius={99} />
      </S.ChipSkeleton>
    </S.ContainerB>
  </>
);

export default PhotoInfoFallback;
