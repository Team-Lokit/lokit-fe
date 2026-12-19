'use client';

import { useGetPhotoDetail, useGetSelectableAlbums } from '@repo/api-client';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { STATE_SOURCE } from '../../_constants/stateSource';
import { TOOLTIP_TEXT } from '../../_constants/tooltipText';
import { usePhotoContext } from '../../_contexts/PhotoContext';
import AlbumSelectOverlay from '../../add/note/_components/AlbumSelectOverlay';
import LocationSelectOverlay from '../../add/note/_components/LocationSelectOverlay';
import MemoModal from '../../add/note/_components/MemoModal';
import useAlbumModal from '../../add/note/_hooks/useAlbumModal';
import useLocationModal from '../../add/note/_hooks/useLocationModal';
import useMemoModal from '../../add/note/_hooks/useMemoModal';
import * as S from './PhotoEditOverlay.styles';
import type { PhotoLocation } from '@/app/photo/add/_types/photo';
import AlbumSmallIcon from '@/assets/images/albumSmall.svg';
import ArrowRightIcon from '@/assets/images/arrowRight.svg';
import { PhotoHeader } from '@/components/header';
import Tooltip from '@/components/tooltip/Tooltip';
import Chip from '@/components/buttons/chip/Chip';

interface PhotoEditOverlayProps {
  photoId: number;
  onClose: () => void;
  onSave: (data: {
    photoId: number;
    memo?: string;
    albumId?: number | null;
    location: PhotoLocation;
  }) => void;
  isSaving?: boolean;
}

export default function PhotoEditOverlay({
  photoId,
  onClose,
  onSave,
  isSaving = false,
}: PhotoEditOverlayProps) {
  const { initPhotoEditState, editStatePhotoId } = usePhotoContext();
  const { data: photoDetail, isLoading } = useGetPhotoDetail(photoId);
  // 닫히는 애니메이션 중인지
  const isPresent = useIsPresent();

  // 상세 응답에 albumId가 없어 앨범명으로 찾는다 (커플 내 앨범명은 중복 불가)
  // 기본 앨범은 선택 목록에 없으므로 null → 저장 시 기본 앨범 유지
  const { data: selectableAlbums, isPending: isSelectableAlbumsPending } =
    useGetSelectableAlbums();
  const originalAlbum =
    selectableAlbums?.albums?.find((album) => album.title === photoDetail?.albumName) ??
    null;

  // 수정 입력값이 다른 사진 것이면 이 사진 정보로 새로 채운다
  // (같은 사진이면 상세 정보를 다시 받아와도 입력 중이던 값 유지)
  useEffect(() => {
    if (!isPresent) return;
    if (isSelectableAlbumsPending) return;
    if (photoDetail && editStatePhotoId !== photoId) {
      initPhotoEditState(
        {
          memo: photoDetail.description || '',
          selectedAlbum:
            originalAlbum?.id && originalAlbum.title
              ? { id: originalAlbum.id, title: originalAlbum.title }
              : null,
          selectedLocation:
            photoDetail.latitude != null && photoDetail.longitude != null
              ? {
                  latitude: photoDetail.latitude,
                  longitude: photoDetail.longitude,
                  address: photoDetail.address,
                }
              : null,
        },
        photoId,
      );
    }
  }, [
    isPresent,
    isSelectableAlbumsPending,
    photoDetail,
    photoId,
    editStatePhotoId,
    originalAlbum,
    initPhotoEditState,
  ]);

  const {
    memo,
    tempMemo,
    setTempMemo,
    isOpen: isMemoModalOpen,
    openModal: handleAddMemo,
    closeModal: handleMemoModalClose,
    submitMemo: handleMemoSubmit,
  } = useMemoModal({ stateSource: STATE_SOURCE.EDIT });

  const {
    selectedAlbum,
    tempSelectedAlbumId,
    setTempSelectedAlbumId,
    searchQuery,
    setSearchQuery,
    albums,
    isLoading: isAlbumsLoading,
    isOpen: isAlbumModalOpen,
    openModal: handleAlbumSelect,
    closeModal: handleAlbumModalClose,
    submitAlbum: handleAlbumSubmit,
    resetAlbum: handleAlbumReset,
  } = useAlbumModal({ stateSource: STATE_SOURCE.EDIT });

  const shouldShowLocationUpdatedToastRef = useRef(false); // 사용자가 위치 선택 모달에서 수정한 건지 확인
  const [isTooltipVisible, setIsTooltipVisible] = useState(true);

  const {
    selectedLocation,
    tempSelectedLocationId,
    setTempSelectedLocationId,
    searchQuery: locationSearchQuery,
    setSearchQuery: setLocationSearchQuery,
    locations,
    isLoading: isLocationsLoading,
    isOpen: isLocationModalOpen,
    openModal: handleAddLocation,
    closeModal: handleLocationModalClose,
    submitLocation: handleLocationSubmit,
  } = useLocationModal({ stateSource: STATE_SOURCE.EDIT });

  const handleSave = () => {
    const latitude = selectedLocation?.latitude;
    const longitude = selectedLocation?.longitude;
    const hasValidLocation = latitude != null && longitude != null;

    if (!hasValidLocation) {
      return;
    }

    onSave({
      photoId,
      memo: memo || undefined,
      albumId: selectedAlbum?.id,
      location: { latitude, longitude },
    });
  };

  if (isLoading || !photoDetail) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100dvh',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.8)',
        }}
      >
        불러오는 중...
      </motion.div>
    );
  }

  const hasLocation = !!photoDetail.address || !!selectedLocation;
  const locationText = selectedLocation
    ? selectedLocation.roadAddress ||
      selectedLocation.address ||
      selectedLocation.placeName
    : photoDetail.address;

  const isMemoModified = memo !== (photoDetail.description || '');
  const isAlbumModified = (selectedAlbum?.id ?? null) !== (originalAlbum?.id ?? null);
  const isLocationModified =
    selectedLocation !== null &&
    (selectedLocation.latitude !== photoDetail.latitude ||
      selectedLocation.longitude !== photoDetail.longitude);
  const isModified = isMemoModified || isAlbumModified || isLocationModified;

  const getTooltipText = () => {
    if (isModified) {
      return TOOLTIP_TEXT.LOCATION_MODIFIED;
    }
    if (hasLocation) {
      return TOOLTIP_TEXT.LOCATION_SAVED;
    }
    return TOOLTIP_TEXT.LOCATION_EMPTY;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed',
        display: 'flex',
        justifyContent: 'center',
        inset: 0,
        height: '100dvh',
        zIndex: 100,
        overflow: 'hidden',
      }}
    >
      <S.Container>
        <S.PhotoSection>
          <S.PhotoFrame>
            <S.PhotoBlurBackground>
              <img src={photoDetail.url} alt="" />
            </S.PhotoBlurBackground>

            <S.PhotoMain>
              <img src={photoDetail.url} alt={`photo-${photoDetail.id}`} />
            </S.PhotoMain>
          </S.PhotoFrame>

          <S.TopOverlay>
            <PhotoHeader onClickBack={onClose} showMenu={false} />
          </S.TopOverlay>

          <S.MemoAlbumOverlay>
            <S.MemoButton type="button" onClick={handleAddMemo}>
              {memo || '메모 추가...'}
            </S.MemoButton>

            <S.ChipContainer>
              <S.LocationChipContainer>
                <AnimatePresence>
                  {isTooltipVisible && (
                    <S.LocationTooltipPositioner
                      initial={{
                        opacity: 0,
                        y: 20,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 100,
                        damping: 15,
                        delay: 0.5,
                      }}
                    >
                      <Tooltip
                        status={hasLocation ? 'info' : 'error'}
                        tooltipText={
                          hasLocation
                            ? '사진의 위치 정보를 자동으로 불러왔어요.'
                            : '반드시 위치를 추가해 주세요.'
                        }
                        showClose
                        arrowPosition="bottom"
                        arrowAlign="left"
                        onClose={() => setIsTooltipVisible(false)}
                      />
                    </S.LocationTooltipPositioner>
                  )}
                </AnimatePresence>

                <Chip
                  size="small"
                  icon={
                    <S.ChipIconWrapper>
                      <S.LocationArrowIcon />
                    </S.ChipIconWrapper>
                  }
                  text={hasLocation ? (locationText ?? '') : '위치 추가'}
                  onClick={handleAddLocation}
                />
              </S.LocationChipContainer>

              <Chip
                size="small"
                icon={
                  <S.ChipIconWrapper>
                    <AlbumSmallIcon />
                  </S.ChipIconWrapper>
                }
                text={selectedAlbum?.title || '앨범 선택...'}
                onClick={!selectedAlbum ? handleAlbumSelect : undefined}
                onCancel={selectedAlbum ? handleAlbumReset : undefined}
              />
            </S.ChipContainer>
          </S.MemoAlbumOverlay>
        </S.PhotoSection>

        <S.BottomContainer>
          <S.SaveButton
            type="button"
            aria-label="저장"
            onClick={handleSave}
            disabled={isSaving || !selectedLocation}
          >
            <S.SaveIcon>
              <ArrowRightIcon width={24} height={24} />
            </S.SaveIcon>
          </S.SaveButton>
        </S.BottomContainer>
      </S.Container>

      <MemoModal
        isOpen={isMemoModalOpen}
        tempMemo={tempMemo}
        onChangeTempMemo={setTempMemo}
        onClose={handleMemoModalClose}
        onSubmit={handleMemoSubmit}
      />

      <AlbumSelectOverlay
        isOpen={isAlbumModalOpen}
        albums={albums}
        isLoading={isAlbumsLoading}
        selectedAlbumId={tempSelectedAlbumId}
        searchQuery={searchQuery}
        onChangeSearchQuery={setSearchQuery}
        onSelectAlbum={setTempSelectedAlbumId}
        onClose={handleAlbumModalClose}
        onSubmit={handleAlbumSubmit}
      />

      <LocationSelectOverlay
        isOpen={isLocationModalOpen}
        locations={locations}
        isLoading={isLocationsLoading}
        selectedLocationId={tempSelectedLocationId}
        searchQuery={locationSearchQuery}
        onChangeSearchQuery={setLocationSearchQuery}
        onSelectLocation={setTempSelectedLocationId}
        onClose={handleLocationModalClose}
        onSubmit={handleLocationSubmit}
      />
    </motion.div>
  );
}
