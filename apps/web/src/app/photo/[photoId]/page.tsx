'use client';

import { usePendingPhotoDetail } from '@/hooks/usePendingPhotosViewModel';
import {
  getGetCommentsQueryOptions,
  getGetPhotoDetailQueryOptions,
  useGetComments,
  useGetPhotoDetail,
} from '@repo/api-client';
import { AnimatePresence } from 'framer-motion';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useTrackPage } from '@/hooks/analytics/useTrackPage';
import { useGoBackOrHome } from '@/hooks/useGoBackOrHome';
import type { PhotoDetailSource } from '@/lib/analytics/events';
import DeleteConfirmModal from './_components/DeleteConfirmModal';
import PhotoEditOverlay from './_components/PhotoEditOverlay';
import PhotoInfo from './_components/PhotoInfo/PhotoInfo';
import PendingPhotoInfo from './_components/PhotoInfo/PendingPhotoInfo';
import PhotoLoadError, { isDeletedPhotoError } from './_components/PhotoLoadError';

const VALID_SOURCES: readonly PhotoDetailSource[] = [
  'home_map',
  'home_grid',
  'home_calendar',
  'album_detail',
];
import {
  useLongPress,
  useMarkPushNotificationAsRead,
  usePhotoData,
  usePhotoDelete,
  usePhotoEdit,
  usePhotoSlider,
} from './_hooks';
import * as S from './page.styles';
import PhotoHeader from '@/components/header/photo/PhotoHeader';
import Menu from '@/components/menu/Menu';

export default function PhotoViewPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const goBackOrHome = useGoBackOrHome();

  const photoId = Number(params.photoId);
  const albumIdFromQuery = searchParams.get('albumId')
    ? Number(searchParams.get('albumId'))
    : undefined;
  const clusterIdFromQuery = searchParams.get('clusterId') || undefined;
  const dateFromQuery = searchParams.get('date') || undefined;

  useMarkPushNotificationAsRead();

  // --- Pending photo ---
  const {
    isPendingMode,
    pendingPhoto,
    effectivePhotoId,
    resolvedServerId,
    isUploading,
    isError,
    activePendingId,
    setActivePendingId,
    removePendingPhoto,
    resolveDisplayData,
  } = usePendingPhotoDetail({ photoId, albumIdFromQuery });

  const { photoDetail, photos, isPhotoLoading } = usePhotoData({
    photoId: effectivePhotoId,
    albumIdFromQuery,
    clusterIdFromQuery,
    dateFromQuery,
    enabled: !isPendingMode,
  });

  // 서버 데이터가 로드되면 activePendingId 정리
  useEffect(() => {
    if (resolvedServerId !== null && photoDetail) {
      setActivePendingId(null);
    }
  }, [resolvedServerId, photoDetail, setActivePendingId]);

  const {
    currentPhotoIndex,
    currentPhoto,
    thumbnailContainerRef,
    handlePrevPhoto,
    handleNextPhoto,
    handleThumbnailClick,
  } = usePhotoSlider({
    photos,
    initialPhotoId: effectivePhotoId,
    albumIdFromQuery,
    clusterIdFromQuery,
    dateFromQuery,
  });

  // 슬라이더에서 현재 선택된 사진의 상세 정보 조회 (헤더 메뉴의 수정 가능 여부 등)
  // 하단 정보는 PhotoInfo가 같은 쿼리를 Suspense로 읽는다
  const currentPhotoIdForDetail = currentPhoto?.id ?? effectivePhotoId;
  const {
    data: displayPhotoDetail,
    error: photoDetailError,
    isError: isPhotoDetailError,
    isFetching: isPhotoDetailFetching,
    refetch: refetchPhotoDetail,
  } = useGetPhotoDetail(currentPhotoIdForDetail, {
    query: {
      ...getGetPhotoDetailQueryOptions(currentPhotoIdForDetail),
      enabled: !isPendingMode && currentPhotoIdForDetail > 0,
    },
  });

  // 자동 재요청(retry: 1) 후에도 실패하면 사진 자리에 안내를 보여준다.
  // 받아 둔 정보가 있는데 다시 받기만 실패한 경우는 그대로 보여주되, 삭제(404)됐으면 안내한다.
  const isPhotoLoadFailed =
    !isPendingMode &&
    isPhotoDetailError &&
    (!displayPhotoDetail || isDeletedPhotoError(photoDetailError));

  const { isOverlayVisible, longPressHandlers } = useLongPress();

  const {
    isEditing,
    isSaving,
    editingPhotoId,
    openEditOverlay,
    closeEditOverlay,
    saveEdit,
  } = usePhotoEdit();

  const {
    isModalOpen: isDeleteModalOpen,
    isDeleting,
    openDeleteModal,
    closeDeleteModal,
    confirmDelete,
  } = usePhotoDelete();

  // 표시할 데이터 결정 (pending vs server)
  const {
    photoUrl: resolvedPhotoUrl,
    description: resolvedDescription,
    takenAt: resolvedTakenAt,
    detail: resolvedDetail,
    displayPhotoId,
  } = resolveDisplayData({ photoDetail, currentPhoto, displayPhotoDetail });

  // 댓글 수도 상세 조회와 함께 미리 받아 둔다 (PhotoInfo가 마운트된 뒤에 시작하면 늦어짐)
  // PhotoInfo와 같은 캐시를 쓰도록 PhotoInfo에 넘기는 displayPhotoId로 조회한다
  useGetComments(displayPhotoId, {
    query: {
      ...getGetCommentsQueryOptions(displayPhotoId),
      enabled: !isPendingMode && displayPhotoId > 0,
    },
  });

  const handleClickComments = () => {
    router.push(`/photo/${displayPhotoId}/comments`);
  };

  const sourceParam = searchParams.get('source');
  const source: PhotoDetailSource = VALID_SOURCES.includes(
    sourceParam as PhotoDetailSource,
  )
    ? (sourceParam as PhotoDetailSource)
    : 'home_map';

  useTrackPage(
    'screen_view_photo_detail',
    photoDetail && displayPhotoId !== undefined
      ? { photo_id: String(displayPhotoId), source, has_memo: !!resolvedDescription }
      : null,
    displayPhotoId,
  );

  const handleBack = () => {
    if (activePendingId) {
      setActivePendingId(null);
    }
    goBackOrHome();
  };

  const handleCancelUpload = () => {
    if (pendingPhoto) {
      removePendingPhoto(pendingPhoto.pendingId);
      setActivePendingId(null);
      router.back();
    }
  };

  // Pending 사진이 외부에서 제거된 경우 (자동 정리 등) 뒤로 이동
  useEffect(() => {
    if (activePendingId && !pendingPhoto && resolvedServerId === null) {
      setActivePendingId(null);
      router.back();
    }
  }, [activePendingId, pendingPhoto, resolvedServerId, setActivePendingId, router]);

  // 로딩 상태 (서버 모드에서만)
  if (!isPendingMode && isPhotoLoading) {
    return (
      <S.Container>
        <S.LoadingContainer>불러오는 중...</S.LoadingContainer>
      </S.Container>
    );
  }

  // 사진 없음 (서버 모드 + 서버 전환 중이 아닐 때만)
  // 조회 실패는 아래에서 사진 자리에 안내를 보여준다
  if (
    !isPendingMode &&
    !isPhotoLoadFailed &&
    resolvedServerId === null &&
    !photoDetail &&
    photos.length === 0
  ) {
    return (
      <S.Container>
        <S.LoadingContainer>사진을 찾을 수 없습니다.</S.LoadingContainer>
      </S.Container>
    );
  }

  // Pending 사진이 없는 경우
  if (isPendingMode && !pendingPhoto) {
    return null;
  }

  return (
    <S.Container {...longPressHandlers}>
      <S.PhotoSection>
        {isPhotoLoadFailed ? (
          <PhotoLoadError
            error={photoDetailError}
            onRetry={() => void refetchPhotoDetail()}
            isRetrying={isPhotoDetailFetching}
          />
        ) : (
          <>
            <S.PhotoBlurBackground>
              <img src={resolvedPhotoUrl || ''} alt="" />
            </S.PhotoBlurBackground>

            <S.PhotoMain>
              <img src={resolvedPhotoUrl || ''} alt={`photo-${resolvedDetail?.id}`} />
            </S.PhotoMain>
          </>
        )}
      </S.PhotoSection>

      {!isPendingMode && photos.length > 1 && (
        <>
          <S.TouchAreaLeft onClick={handlePrevPhoto} />
          <S.TouchAreaRight onClick={handleNextPhoto} />
        </>
      )}

      {isOverlayVisible && (
        <>
          <S.HeaderWrapper>
            <PhotoHeader
              onClickBack={handleBack}
              showMenu={!isPendingMode && !!resolvedDetail?.isEditable}
            >
              {!isPendingMode && resolvedDetail?.isEditable && (
                <PhotoHeader.Menu>
                  <Menu>
                    <PhotoHeader.Item onClick={() => openEditOverlay(displayPhotoId)}>
                      기록 수정하기
                    </PhotoHeader.Item>
                    <PhotoHeader.Item variant="danger" onClick={openDeleteModal}>
                      사진 삭제
                    </PhotoHeader.Item>
                  </Menu>
                </PhotoHeader.Menu>
              )}
            </PhotoHeader>
          </S.HeaderWrapper>

          <S.BottomOverlay>
            {isPendingMode ? (
              <PendingPhotoInfo
                description={resolvedDescription}
                takenAt={resolvedTakenAt}
              />
            ) : (
              displayPhotoId > 0 &&
              !isPhotoLoadFailed && (
                <PhotoInfo
                  photoId={displayPhotoId}
                  takenAt={resolvedTakenAt}
                  onClickComments={handleClickComments}
                />
              )
            )}

            {/* Pending: 진행률 바 */}
            {isPendingMode && isUploading && pendingPhoto && (
              <S.ProgressBarWrapper>
                <S.ProgressBarTrack>
                  <S.ProgressBarFill style={{ width: `${pendingPhoto.progress}%` }} />
                </S.ProgressBarTrack>
                <S.ProgressLabel>{pendingPhoto.progress}%</S.ProgressLabel>
              </S.ProgressBarWrapper>
            )}

            {/* Pending: 에러 메시지 */}
            {isPendingMode && isError && pendingPhoto && (
              <S.ProgressLabel>
                {pendingPhoto.errorMessage || '업로드에 실패했습니다.'}
              </S.ProgressLabel>
            )}

            {/* Pending: 취소/삭제 버튼 */}
            {isPendingMode && (isUploading || isError) && (
              <S.CancelUploadButton type="button" onClick={handleCancelUpload}>
                {isUploading ? '업로드 취소' : '삭제'}
              </S.CancelUploadButton>
            )}

            {/* 서버 모드: 썸네일 슬라이더 */}
            {!isPendingMode && photos.length > 1 ? (
              <S.SliderWrapper>
                <S.ThumbnailSlider ref={thumbnailContainerRef}>
                  {photos.map((photo, index) => (
                    <S.ThumbnailItem
                      key={photo.id}
                      $isActive={index === currentPhotoIndex}
                      onClick={() => handleThumbnailClick(index)}
                    >
                      <S.ThumbnailImage src={photo.url} alt="" />
                    </S.ThumbnailItem>
                  ))}
                </S.ThumbnailSlider>
              </S.SliderWrapper>
            ) : (
              <S.EmptySlider />
            )}
          </S.BottomOverlay>
        </>
      )}

      {!isPendingMode && (
        <>
          <AnimatePresence>
            {isEditing && editingPhotoId && (
              <PhotoEditOverlay
                photoId={editingPhotoId}
                onClose={closeEditOverlay}
                onSave={saveEdit}
                isSaving={isSaving}
              />
            )}
          </AnimatePresence>

          <DeleteConfirmModal
            isOpen={isDeleteModalOpen}
            isDeleting={isDeleting}
            onClose={closeDeleteModal}
            onConfirm={() =>
              confirmDelete({
                photoId: displayPhotoId,
                albumId: albumIdFromQuery,
                clusterId: clusterIdFromQuery,
              })
            }
          />
        </>
      )}
    </S.Container>
  );
}
