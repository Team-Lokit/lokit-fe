import { Suspense } from 'react';
import { useGetCommentsSuspense, useGetPhotoDetailSuspense } from '@repo/api-client';
import CommentIcon from '@/assets/images/comment.svg';
import AlbumSmallIcon from '@/assets/images/albumSmall.svg';
import LocationArrowIcon from '@/assets/images/locationArrow.svg';
import Chip from '@/components/buttons/chip/Chip';
import QueryRetryBoundary from '@/components/common/queryRetryBoundary/QueryRetryBoundary';
import { formatPhotoDate } from '@/app/photo/[photoId]/utils/formatPhotoDate';
import PhotoInfoFallback from './PhotoInfoFallback';
import PhotoMemo from './PhotoMemo';
import * as S from './PhotoInfo.styles';

interface PhotoInfoProps {
  photoId: number;
  /** 목록 데이터로 이미 알고 있는 촬영일. 상세 정보를 받기 전에도 바로 보여준다. */
  takenAt?: string;
  onClickComments: () => void;
}

/**
 * 사진 상세 하단 정보 (업로더 · 메모 · 날짜 · 주소 · 앨범 · 댓글 수)
 *
 * - 사진마다 상세/댓글 조회를 따로 하므로, 받는 동안에는 스켈레톤(PhotoInfoFallback)을 보여준다.
 * - 조회가 다시 실패하면 날짜만 남긴다.
 */
const PhotoInfo = ({ photoId, takenAt, onClickComments }: PhotoInfoProps) => (
  // 사진이 바뀌면 메모 펼침 상태와 에러 상태를 초기화한다
  <QueryRetryBoundary key={photoId} fallback={<PhotoInfoError takenAt={takenAt} />}>
    <Suspense fallback={<PhotoInfoFallback takenAt={takenAt} />}>
      <PhotoInfoContent
        photoId={photoId}
        takenAt={takenAt}
        onClickComments={onClickComments}
      />
    </Suspense>
  </QueryRetryBoundary>
);

const PhotoInfoContent = ({ photoId, takenAt, onClickComments }: PhotoInfoProps) => {
  // 두 조회는 페이지에서 함께 시작해 두므로, 여기서 순서대로 읽어도 기다리는 시간은 늘지 않는다
  const { data: detail } = useGetPhotoDetailSuspense(photoId);
  const { data: comments } = useGetCommentsSuspense(photoId);

  return (
    <>
      <S.ContainerA>
        <S.UploaderInfo>
          <S.ProfileImage
            src={detail.uploaderProfileImageUrl}
            alt={detail.uploaderName || '프로필'}
          />
          <S.UploaderName>{detail.uploaderName || '알 수 없음'}</S.UploaderName>
        </S.UploaderInfo>
        {detail.description && <PhotoMemo text={detail.description} />}
      </S.ContainerA>

      <S.ContainerB>
        <Chip text={formatPhotoDate(detail.takenAt ?? takenAt)} size="small" />
        {!!detail.address && (
          <Chip
            text={detail.address}
            size="small"
            icon={
              <S.ChipIcon>
                <LocationArrowIcon width={12} height={12} />
              </S.ChipIcon>
            }
          />
        )}
        <Chip
          text={detail.albumName || '앨범 없음'}
          size="small"
          icon={
            <S.ChipIcon>
              <AlbumSmallIcon />
            </S.ChipIcon>
          }
        />
        <Chip
          text={`${comments.comments?.length ?? 0}`}
          size="small"
          icon={
            <S.ChipIcon>
              <CommentIcon width={14} height={14} />
            </S.ChipIcon>
          }
          onClick={onClickComments}
        />
      </S.ContainerB>
    </>
  );
};

/** 다시 조회해도 실패했을 때: 이미 알고 있는 촬영일만 보여준다 */
const PhotoInfoError = ({ takenAt }: Pick<PhotoInfoProps, 'takenAt'>) => (
  <S.ContainerB>
    <Chip text={formatPhotoDate(takenAt)} size="small" />
  </S.ContainerB>
);

export default PhotoInfo;
