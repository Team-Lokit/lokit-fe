'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getGetClusterPhotosQueryOptions, useGetMyPage } from '@repo/api-client';
import MapView from '@/components/map/MapView';
import Sidebar from '@/components/sidebar/Sidebar';
import ViewSwitcher, {
  isViewType,
  VIEW_TYPE,
  VIEW_TYPE_PARAM,
} from '@/components/viewSwitcher/ViewSwitcher';
import PhotoGridContainer from '@/components/photoGridContainer/PhotoGridContainer';
import PhotoGridItem from '@/components/photoGridItem/PhotoGridItem';
import CalendarView from './CalendarView';
import HomeEmptyState from '@/components/common/homeEmptyState/HomeEmptyState';
import AddIcon from '@/assets/images/add.svg';
import MenuButton from '@/components/buttons/menuButton/MenuButton';
import TextButton from '@/components/buttons/textButton/TextButton';
import { MapPin } from '@/types/map.type';
import { ROUTES } from '@/constants/routes';
import { VIEW_CONTEXT_TYPE } from '@/constants/viewContext';
import { track } from '@/lib/analytics';
import { useTrackPage } from '@/hooks/analytics/useTrackPage';
import * as S from '../page.styles';
import { DEFAULT_LOCATION } from '../constants';
import { useMapRouteViewState } from '../_hooks/useMapRouteViewState';
import { useMapRouteViewContext } from '../_hooks/useMapRouteViewContext';
import { useMapRouteData } from '../_hooks/useMapRouteData';
import { usePendingPhotosViewModel } from '@/hooks/usePendingPhotosViewModel';
import {
  calculatePhotoCount,
  calculateCenterFromAlbumPhotos,
} from '../_utils/mapRoute.calc';
import { MapRouteHeader } from './MapRouteHeader';
import { AlbumAddModalContainer } from './albumAddModal/AlbumAddModalContainer';
import { AlbumRenameModalContainer } from './albumRenameModal/AlbumRenameModalContainer';
import { AlbumDeleteModalContainer } from './albumDeleteModal/AlbumDeleteModalContainer';
import LocationPermissionModal from './locationPermissionModal/LocationPermissionModal';
import PhotoSourceSheet from './photoSourceSheet/PhotoSourceSheet';
import { validateCenterCoordinate } from '../_utils/mapRoute.calc';
import { saveClusterToSession } from '@/utils/sessionStorage';
import { readLastViewType, saveLastViewType } from '@/utils/viewTypeStorage';
import { checkIsInWebView } from '@/utils/environment';
import { useLocationPermissionModal } from '@/hooks/useLocationPermissionModal';
import { useNotificationPermissionSync } from '@/hooks/useNotificationPermissionSync';
import { useDeviceTokenSync } from '@/hooks/useDeviceTokenSync';
import { usePhotoContext } from '@/app/photo/_contexts/PhotoContext';
import { usePhotoSelect } from '@/app/photo/add/_hooks/usePhotoSelect';
import type { SelectedPhoto } from '@/app/photo/add/_types/photo';
import Chip from '@/components/buttons/chip/Chip';
import { usePrefetchSidoBoundary } from '@/components/map/regionPhotoLayer/useRegionBoundaries';

// 뷰 변경 시 URL 쿼리가 함께 갱신되므로 저장값 변경을 구독할 필요가 없음
const subscribeNoop = () => () => {};
const getServerLastViewType = () => undefined;

export default function MapRoute() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // 사이드바 상태
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const searchParams = useSearchParams();
  const viewTypeParam = searchParams.get(VIEW_TYPE_PARAM);
  // URL에 뷰가 없으면 마지막으로 선택한 뷰로 진입
  // 서버 렌더·hydration 시점엔 저장값을 알 수 없으므로(undefined) 뷰를 확정하지 않음(null)
  // → 기본 뷰(지도)가 잠깐 보였다가 바뀌는 현상 방지
  const lastViewType = useSyncExternalStore(
    subscribeNoop,
    readLastViewType,
    getServerLastViewType,
  );
  const activeView = isViewType(viewTypeParam)
    ? viewTypeParam
    : lastViewType === undefined
      ? null
      : (lastViewType ?? VIEW_TYPE.MAP);

  // 사용자 프로필 데이터
  const { data: myPageData, isPending: isMyPagePending } = useGetMyPage();

  // 상태 관리
  const {
    viewState,
    mapViewRef,
    handleViewStateChange,
    isViewRestored,
    saveViewForReturn,
  } = useMapRouteViewState();

  const { viewContext, setViewContext, selectedAlbumId } = useMapRouteViewContext();

  const pushKeepingMapView = useCallback(
    (url: string) => {
      saveViewForReturn();
      router.push(url);
    },
    [saveViewForReturn, router],
  );

  // 데이터 페칭
  const {
    albumList,
    albumDetail,
    isAlbumDetailLoading,
    albumMapInfo,
    mapPins,
    totalHistoryCount,
    profileImageUrl,
    clusterExpansionData,
  } = useMapRouteData({
    viewState,
    viewContext,
    selectedAlbumId,
  });

  const { albumList: mergedAlbumList, displayPhotos } = usePendingPhotosViewModel(
    albumList,
    albumDetail,
  );

  // 사진 추가
  const { addPhotos, setSelectedPhoto, setInitialAlbumId, resetPhotoNoteState } =
    usePhotoContext();

  const handlePhotosSelected = useCallback(
    (newPhotos: SelectedPhoto[]) => {
      addPhotos(newPhotos);
      if (newPhotos.length > 0) {
        const source =
          viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL ? 'album_detail' : 'home';
        track('select_photo', {
          photo_count: newPhotos.length,
          source,
        });
        setSelectedPhoto(newPhotos[0]);
        resetPhotoNoteState(newPhotos[0]);
        const albumId =
          viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL
            ? viewContext.albumId
            : null;
        setInitialAlbumId(albumId);
        router.push(ROUTES.PHOTO.NOTE.ADD);
      }
    },
    [
      addPhotos,
      setSelectedPhoto,
      resetPhotoNoteState,
      setInitialAlbumId,
      router,
      viewContext,
    ],
  );

  const { selectPhotosFromLibrary, selectPhotosFromCamera } = usePhotoSelect({
    onPhotosSelected: handlePhotosSelected,
  });

  const { isOpen: isLocationDeniedModalOpen, close: handleCloseLocationDeniedModal } =
    useLocationPermissionModal();
  useNotificationPermissionSync();
  useDeviceTokenSync();
  usePrefetchSidoBoundary();

  // 모달 상태 관리
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isPhotoSourceSheetOpen, setIsPhotoSourceSheetOpen] = useState(false);
  const [menuAlbumId, setMenuAlbumId] = useState<number | undefined>(undefined);
  const [menuAlbumTitle, setMenuAlbumTitle] = useState<string | undefined>(undefined);

  const isCustomAlbumSelected =
    selectedAlbumId != null && selectedAlbumId !== mergedAlbumList[0]?.id;

  // 앨범이 선택되었을 때 앨범의 중심 위치로 지도 이동
  useEffect(() => {
    // 사진 상세·앨범 페이지에서 돌아와 직전 위치를 복원한 경우엔 그 위치를 유지
    if (isViewRestored) {
      return;
    }

    if (!selectedAlbumId) {
      return;
    }

    if (!isCustomAlbumSelected) {
      handleViewStateChange(DEFAULT_LOCATION);
      return;
    }

    let centerInfo = null;
    if (albumDetail?.photos && albumDetail.photos.length > 0) {
      centerInfo = calculateCenterFromAlbumPhotos(albumDetail.photos);
    } else if (albumMapInfo) {
      centerInfo = validateCenterCoordinate(
        albumMapInfo.centerLongitude,
        albumMapInfo.centerLatitude,
        albumMapInfo.boundingBox,
      );
    }

    if (centerInfo) {
      handleViewStateChange({
        longitude: centerInfo.longitude,
        latitude: centerInfo.latitude,
        zoom: centerInfo.zoom,
      });
    }
  }, [
    isViewRestored,
    selectedAlbumId,
    isCustomAlbumSelected,
    albumDetail,
    albumMapInfo,
    handleViewStateChange,
  ]);

  useTrackPage(
    'screen_view_home',
    activeView &&
      viewContext.type === VIEW_CONTEXT_TYPE.HOME &&
      totalHistoryCount !== undefined
      ? { view_mode: activeView, total_records: totalHistoryCount }
      : null,
  );

  useTrackPage(
    'screen_view_album_detail',
    activeView &&
      viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL &&
      albumDetail?.id !== undefined
      ? {
          album_id: String(albumDetail.id),
          album_name: albumDetail.title ?? '',
          record_count: albumDetail.photoCount ?? 0,
          view_mode: activeView,
        }
      : null,
    albumDetail?.id,
  );

  // 계산된 데이터
  const photoCount = useMemo(() => {
    return calculatePhotoCount(viewContext, albumDetail, 0, totalHistoryCount);
  }, [viewContext, albumDetail, totalHistoryCount]);

  const hasPhoto = (albumDetail?.photoCount ?? 0) > 0 || displayPhotos.length > 0;
  // 홈에서는 기본 앨범 ID(마이페이지 응답)를 받기 전까지 앨범 사진 조회가 비활성 상태라
  // isAlbumDetailLoading이 false로 나오므로, 그동안도 로딩으로 취급해 빈 화면 노출을 막음
  const isGridLoading =
    isAlbumDetailLoading || (selectedAlbumId === null && isMyPagePending);

  const selectedAlbumTitle = albumDetail?.title;

  const handlePinClick = async (pin: MapPin) => {
    if (!pin.isCluster) {
      track('click_map_photo_pin', {
        photo_id: String(pin.id),
        /** @deprecated /map/me v1.1 응답에서 위치 정보 사라짐 */
        location_name: '',
      });
      const pinSource =
        viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL ? 'album_detail' : 'home_map';
      const pinUrl = ROUTES.PHOTO.VIEW(pin.id);
      pushKeepingMapView(
        `${pinUrl}${pinUrl.includes('?') ? '&' : '?'}source=${pinSource}`,
      );
      return;
    }

    const clusterId = pin.clusterId;
    if (!clusterId) return;

    track('click_photo_cluster', {
      cluster_count: pin.imageCount,
      location_name: pin.regionName ?? '',
    });

    let photos = clusterExpansionData?.get(clusterId);

    if (!photos) {
      try {
        photos = await queryClient.fetchQuery(getGetClusterPhotosQueryOptions(clusterId));
      } catch {
        console.error('[MapRoute] Failed to load cluster photos');
        return;
      }
    }

    if (!photos?.length) return;

    saveClusterToSession(clusterId, photos);
    const firstPhotoId = photos.find((photo) => !!photo.id)?.id;
    if (!firstPhotoId) return;

    const clusterSource =
      viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL ? 'album_detail' : 'home_map';
    pushKeepingMapView(
      `${ROUTES.PHOTO.VIEW_WITH_CLUSTER(firstPhotoId, clusterId)}&source=${clusterSource}`,
    );
  };

  const handleOpenSidebar = () => {
    track('click_sidebar_open', {
      total_records: totalHistoryCount ?? 0,
    });
    setIsSidebarOpen(true);
  };

  const handleSidebarNewAlbum = () => {
    track('click_sidebar_new_album', {});
    setIsAddModalOpen(true);
  };

  const handleSelectAlbum = (albumId: number, position: number) => {
    const album = mergedAlbumList.find((a) => a.id === albumId);
    track('click_sidebar_album', {
      album_id: String(albumId),
      album_name: album?.title ?? '',
      album_position: position,
    });
    setViewContext({ type: VIEW_CONTEXT_TYPE.ALBUM_DETAIL, albumId });
    setIsSidebarOpen(false);
    pushKeepingMapView(`/album/${albumId}?${searchParams.toString()}`);
  };

  const handleRenameAlbum = (albumId: number) => {
    const album = mergedAlbumList.find((a) => a.id === albumId);
    setMenuAlbumId(albumId);
    setMenuAlbumTitle(album?.title ?? '');
    setIsRenameModalOpen(true);
  };

  const handleDeleteAlbum = (albumId: number) => {
    setMenuAlbumId(albumId);
    setIsDeleteModalOpen(true);
  };

  const handleCloseRenameModal = () => {
    setIsRenameModalOpen(false);
    setMenuAlbumId(undefined);
    setMenuAlbumTitle(undefined);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setMenuAlbumId(undefined);
  };

  return (
    <S.Wrapper>
      <S.HeaderContainer>
        <MapRouteHeader
          viewContext={viewContext}
          selectedAlbumTitle={selectedAlbumTitle}
          onOpenSidebar={handleOpenSidebar}
          onRenameAlbum={
            isCustomAlbumSelected ? () => handleRenameAlbum(selectedAlbumId) : undefined
          }
          onDeleteAlbum={
            isCustomAlbumSelected ? () => handleDeleteAlbum(selectedAlbumId) : undefined
          }
          onClickAlarm={() => router.push(ROUTES.NOTIFICATIONS)}
        />
      </S.HeaderContainer>

      {activeView === VIEW_TYPE.MAP && viewState && (
        <MapView
          ref={mapViewRef}
          locationState={viewState}
          pins={mapPins}
          onPinClick={handlePinClick}
          onViewStateChange={handleViewStateChange}
        />
      )}

      {/* 캘린더는 /calendar API로 직접 조회하므로 앨범 상세 로딩을 기다리지 않는다
          (기다리면 로딩 중 언마운트 → 재마운트되며 요청이 취소·재요청됨) */}
      {activeView === VIEW_TYPE.CALENDAR && (
        <S.CalendarViewContainer>
          <CalendarView
            albumId={
              viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL
                ? viewContext.albumId
                : undefined
            }
            onOpenPhoto={pushKeepingMapView}
          />
        </S.CalendarViewContainer>
      )}

      {activeView === VIEW_TYPE.GRID && !isGridLoading && (
        <S.GridViewContainer>
          {hasPhoto ? (
            <PhotoGridContainer>
              {displayPhotos.map((photo) =>
                photo.kind === 'pending' ? (
                  <PhotoGridItem
                    key={photo.pendingId}
                    src={photo.url}
                    date={photo.takenAt}
                    onClick={() => {}}
                    progress={photo.progress}
                    hasError={photo.status === 'error'}
                  />
                ) : (
                  <PhotoGridItem
                    key={photo.id}
                    src={photo.url ?? ''}
                    date={photo.takenAt}
                    onClick={() => {
                      track('click_grid_photo_thumb', {
                        photo_id: String(photo.id),
                        photo_date: photo.takenAt ?? '',
                      });

                      const gridSource =
                        viewContext.type === VIEW_CONTEXT_TYPE.ALBUM_DETAIL
                          ? 'album_detail'
                          : 'home_grid';

                      pushKeepingMapView(
                        ROUTES.PHOTO.VIEW(photo.id!, {
                          source: gridSource,
                          ...(selectedAlbumId !== null
                            ? { albumId: selectedAlbumId }
                            : {}),
                        }),
                      );
                    }}
                  />
                ),
              )}
            </PhotoGridContainer>
          ) : (
            <S.EmptyState>
              <HomeEmptyState
                onAddPhoto={() => selectPhotosFromLibrary()}
                onAddAlbum={() => setIsAddModalOpen(true)}
              />
            </S.EmptyState>
          )}
        </S.GridViewContainer>
      )}

      <S.ActionColumn>
        <MenuButton
          triggerIcon={(isOpen) => (
            <AddIcon
              style={{
                transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            />
          )}
          placement="top"
        >
          <TextButton
            text="사진 추가"
            onClick={() => {
              track('screen_view_photo_picker', { source: 'home' });
              if (checkIsInWebView()) {
                setIsPhotoSourceSheetOpen(true);
              } else {
                selectPhotosFromLibrary();
              }
            }}
            textAlign="left"
          />
          <TextButton
            text="앨범 추가"
            onClick={() => setIsAddModalOpen(true)}
            textAlign="left"
          />
        </MenuButton>
      </S.ActionColumn>

      {activeView && activeView !== VIEW_TYPE.CALENDAR && (
        <S.FloatingButtonWrapper>
          <Chip text={`기록 ${photoCount}개`} size="medium" />
        </S.FloatingButtonWrapper>
      )}

      {activeView && (
        <S.ViewSwitcherWrapper>
          <ViewSwitcher
            activeView={activeView}
            onChangeView={(view) => {
              if (view !== activeView) {
                track('click_view_mode_switch', {
                  from_mode: activeView,
                  to_mode: view,
                });
              }
              saveLastViewType(view);
              const params = new URLSearchParams(searchParams.toString());
              params.set(VIEW_TYPE_PARAM, view);
              router.replace(`?${params.toString()}`, { scroll: false });
            }}
          />
        </S.ViewSwitcherWrapper>
      )}

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        albums={mergedAlbumList}
        nickname={myPageData?.myName ?? ''}
        dDay={myPageData?.coupledDay ?? 0}
        profileImageUrl={myPageData?.myProfileImageUrl ?? profileImageUrl}
        selectedAlbumId={selectedAlbumId}
        onExplore={() => router.push(ROUTES.EXPLORE)}
        onNewAlbum={handleSidebarNewAlbum}
        onSelectAlbum={handleSelectAlbum}
        onRenameAlbum={handleRenameAlbum}
        onDeleteAlbum={handleDeleteAlbum}
        onMyPage={() => router.push(ROUTES.MYPAGE)}
      />

      <AlbumAddModalContainer
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        currentAlbumCount={mergedAlbumList.length}
      />
      <AlbumRenameModalContainer
        isOpen={isRenameModalOpen}
        onClose={handleCloseRenameModal}
        selectedAlbumId={menuAlbumId ?? selectedAlbumId ?? undefined}
        initialTitle={menuAlbumTitle ?? selectedAlbumTitle}
      />
      <AlbumDeleteModalContainer
        isOpen={isDeleteModalOpen}
        onClose={handleCloseDeleteModal}
        selectedAlbumId={menuAlbumId ?? selectedAlbumId ?? undefined}
      />
      <LocationPermissionModal
        isOpen={isLocationDeniedModalOpen}
        onClose={handleCloseLocationDeniedModal}
      />
      <PhotoSourceSheet
        isOpen={isPhotoSourceSheetOpen}
        onClose={() => setIsPhotoSourceSheetOpen(false)}
        onSelectCamera={selectPhotosFromCamera}
        onSelectLibrary={selectPhotosFromLibrary}
      />
    </S.Wrapper>
  );
}
