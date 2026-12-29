'use client';

import { useQuery } from '@tanstack/react-query';
import { LocationState } from '@/types/map.type';
import { useMapMe } from '@/hooks/queries/useMapMe';
import { useAlbumPhotos } from '@/hooks/queries/useAlbumPhotos';
import {
  useGetAlbumMapInfo,
  useGetClusterPhotos,
  getGetLocationInfoQueryOptions,
  type AlbumWithPhotosResponse,
  type LocationInfoResponse,
  type AlbumThumbnails,
  type AlbumMapInfoResponse,
  type ClusterPhotoResponse,
} from '@repo/api-client';
import { VIEW_CONTEXT_TYPE, type ViewContext } from '@/constants/viewContext';

interface UseMapRouteDataProps {
  viewState: LocationState;
  viewContext: ViewContext;
  selectedAlbumId: number | null;
}

interface UseMapRouteDataReturn {
  albumList: AlbumThumbnails[];
  albumDetail: AlbumWithPhotosResponse | undefined | null;
  isAlbumDetailLoading: boolean;
  albumMapInfo: AlbumMapInfoResponse | undefined;
  mapRegions: ReturnType<typeof useMapMe>['mapRegions'];
  totalHistoryCount: number | undefined;
  profileImageUrl: string | undefined;
  clusterLocationData: LocationInfoResponse | undefined;
  clusterPhotosData: ClusterPhotoResponse[] | undefined;
}

/**
 * 지도 표시에 필요한 모든 데이터를 페칭하는 커스텀 훅
 * /map/me 통합 API 사용으로 네트워크 효율성 개선
 * - 행정구역 클러스터: useMapMe에서 mapRegions로 변환
 * - 선택된 앨범의 상세 정보 및 맵 정보
 * - 클러스터의 위치 및 사진 정보
 */
export const useMapRouteData = ({
  viewState,
  viewContext,
  selectedAlbumId,
}: UseMapRouteDataProps): UseMapRouteDataReturn => {
  // 선택된 앨범의 상세 정보 조회
  const { albumDetail, isLoading: isAlbumDetailLoading } =
    useAlbumPhotos(selectedAlbumId);

  // 선택된 앨범의 맵 정보 (중심 좌표) 조회
  const { data: albumMapInfo } = useGetAlbumMapInfo(selectedAlbumId ?? 0);

  // 앨범, 클러스터 조회
  const { response: mapMeResponse, mapRegions } = useMapMe({
    longitude: viewState.longitude,
    latitude: viewState.latitude,
    zoom: viewState.zoom,
    albumId: selectedAlbumId ?? undefined,
  });

  // 클러스터의 위치 정보 조회
  const clusterLatitude =
    viewContext.type === VIEW_CONTEXT_TYPE.CLUSTER_DETAIL && 'latitude' in viewContext
      ? viewContext.latitude
      : null;
  const clusterLongitude =
    viewContext.type === VIEW_CONTEXT_TYPE.CLUSTER_DETAIL && 'longitude' in viewContext
      ? viewContext.longitude
      : null;

  const { data: clusterLocationData } = useQuery({
    ...getGetLocationInfoQueryOptions({
      longitude: clusterLongitude ?? 0,
      latitude: clusterLatitude ?? 0,
    }),
    enabled: !!clusterLatitude && !!clusterLongitude,
  });

  // 클러스터의 사진 정보 조회
  const clusterId =
    viewContext.type === VIEW_CONTEXT_TYPE.CLUSTER_DETAIL && 'clusterId' in viewContext
      ? viewContext.clusterId
      : null;

  const { data: clusterPhotosData } = useGetClusterPhotos(
    clusterId ?? '',
    selectedAlbumId ? { albumId: selectedAlbumId } : undefined,
  );

  return {
    albumList: mapMeResponse.data?.albums ?? [],
    albumDetail,
    isAlbumDetailLoading,
    albumMapInfo,
    mapRegions,
    totalHistoryCount: mapMeResponse.data?.totalHistoryCount,
    profileImageUrl: mapMeResponse.data?.profileImageUrl,
    clusterLocationData,
    clusterPhotosData,
  };
};
