import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { customFetcher, getGetMapMeV11QueryKey } from '@repo/api-client';
import type {
  GetMapMeV11Params,
  MapMeV2Response,
  RegionClusterResponse,
} from '@repo/api-client';
import { useMemo, useRef } from 'react';
import type { MapPin } from '@/types/map.type';
import { API_URL } from '@/constants';
import { MAP_REGION_CONFIG } from '@/constants/map';
import { parseRegionClusterId } from '@/components/map/regionPhotoLayer/regionBoundary.calc';
import { useIdentifyUser } from '@/hooks/analytics/useIdentifyUser';

/**
 * /map/me v2 (X-API-VERSION: 2.0) 호출
 * 생성된 getMapMeV11 은 버전 헤더를 받지 않아 customFetcher 를 직접 사용한다.
 */
const getMapMeV2 = (params: GetMapMeV11Params, signal?: AbortSignal) =>
  customFetcher<MapMeV2Response>(
    { url: API_URL.MAP.ME, method: 'GET', params, signal },
    { headers: { 'X-API-VERSION': MAP_REGION_CONFIG.API_VERSION } },
  );

/** 행정구역 클러스터 → MapPin */
const convertRegionClusterToMapPin = (cluster: RegionClusterResponse): MapPin => {
  const region = parseRegionClusterId(cluster.clusterId);
  return {
    id: 0,
    albumId: 0,
    latitude: cluster.latitude ?? 0,
    longitude: cluster.longitude ?? 0,
    imageUrl: cluster.thumbnailUrl ?? '',
    imageCount: cluster.count ?? 1,
    clusterId: cluster.clusterId ?? '',
    isCluster: true,
    regionLevel: region?.level,
    regionCode: region?.code,
    regionName: cluster.regionName,
  };
};

/**
 * /map/me v2 API를 호출하여 앨범, 행정구역 클러스터 데이터를 한 번에 조회
 * - 행정구역(시·도 / 시·군·구 / 읍·면·동) 클러스터 → mapPins 로 변환해 지도에서 영역(경계 모양)으로 표시
 * - 줌 15 이상에서도 요청 줌을 MAP_REGION_CONFIG.MAX_REQUEST_ZOOM 으로 제한해 읍·면·동 영역을 유지
 */
export const useMapMe = ({ longitude, latitude, zoom, albumId }: GetMapMeV11Params) => {
  // 마지막으로 받은 데이터 버전 (다음 요청에 실어 보낸다)
  const lastDataVersionRef = useRef<number | undefined>(undefined);

  // 줌 15 이상에서도 개별 사진(핀) 대신 읍·면·동 클러스터(영역)를 받도록 요청 줌을 제한
  const requestZoom = Math.min(zoom, MAP_REGION_CONFIG.MAX_REQUEST_ZOOM);

  const params = useMemo(
    () => ({
      longitude: longitude ?? 0,
      latitude: latitude ?? 0,
      zoom: requestZoom,
      ...(albumId ? { albumId } : {}),
    }),
    [longitude, latitude, requestZoom, albumId],
  );

  const response = useQuery({
    queryKey: getGetMapMeV11QueryKey(params),
    queryFn: async ({ signal }) => {
      const lastDataVersion = lastDataVersionRef.current;
      const requestParams = lastDataVersion ? { ...params, lastDataVersion } : params;
      const data = await getMapMeV2(requestParams, signal);
      if (data.dataVersion !== undefined) lastDataVersionRef.current = data.dataVersion;
      return data;
    },
    placeholderData: keepPreviousData,
  });

  // 세션 시작 시 유저 재식별
  const userId = response.data?.userId;
  useIdentifyUser(userId);

  const mapPins: MapPin[] = useMemo(
    () => (response.data?.clusters ?? []).map(convertRegionClusterToMapPin),
    [response.data],
  );

  return {
    response,
    mapPins,
  };
};
