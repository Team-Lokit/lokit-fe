import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { customFetcher, getGetMapMeV11QueryKey } from '@repo/api-client';
import type {
  GetMapMeV11Params,
  MapMeV2Response,
  MapPhotoResponse,
  RegionClusterResponse,
} from '@repo/api-client';
import { useMemo, useRef, useState, useEffect } from 'react';
import Supercluster from 'supercluster';
import type { MapPin } from '@/types/map.type';
import { API_URL } from '@/constants';
import { MAP_CLUSTERING_CONFIG, MAP_REGION_CONFIG } from '@/constants/map';
import { parseRegionClusterId } from '@/components/map/regionPhotoLayer/regionBoundary.calc';
import { useIdentifyUser } from '@/hooks/analytics/useIdentifyUser';
import {
  convertPhotosToGeoJsonFeatures,
  parseBbox,
  convertClusteredResultsToMapPins,
  extractClusterPhotoData,
  type ClusterPhotoResponse,
} from './_utils/mapClustering.calc';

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
 * /map/me v2 API를 호출하여 앨범, 사진, 행정구역 클러스터 데이터를 한 번에 조회
 * - photos/clusters: 이 훅에서 mapPins로 변환
 * - 행정구역(시·도 / 시·군·구 / 읍·면·동) 클러스터 → 지도에서 영역(경계 모양)으로 표시
 * - 줌 15 이상에서도 요청 줌을 MAP_REGION_CONFIG.MAX_REQUEST_ZOOM 으로 제한해 읍·면·동 영역을 유지
 */
export const useMapMe = ({ longitude, latitude, zoom, albumId }: GetMapMeV11Params) => {
  const [lastDataVersion, setLastDataVersion] = useState<number | undefined>(undefined);

  // 클라이언트 측 클러스터링을 위한 bbox 계산 (longitude, latitude 기반)
  const bbox = useMemo(() => {
    if (longitude !== undefined && latitude !== undefined) {
      const offset = 0.05;
      const west = longitude - offset;
      const south = latitude - offset;
      const east = longitude + offset;
      const north = latitude + offset;
      return `${west},${south},${east},${north}`;
    }
    return '';
  }, [longitude, latitude]);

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
    queryFn: ({ signal }) => {
      const requestParams = lastDataVersion ? { ...params, lastDataVersion } : params;
      return getMapMeV2(requestParams, signal);
    },
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (
      response.data?.dataVersion !== undefined &&
      response.data.dataVersion !== lastDataVersion
    ) {
      setLastDataVersion(response.data.dataVersion);
    }
  }, [response.data?.dataVersion, lastDataVersion]);

  // 세션 시작 시 유저 재식별
  const userId = response.data?.userId;
  useIdentifyUser(userId);

  // Supercluster 인스턴스 생성 (한 번만)
  const superclusterInstance = useMemo(() => {
    return new Supercluster({
      radius: MAP_CLUSTERING_CONFIG.SUPERCLUSTER_RADIUS,
      maxZoom: MAP_CLUSTERING_CONFIG.SUPERCLUSTER_MAX_ZOOM,
      minZoom: MAP_CLUSTERING_CONFIG.CLIENT_CLUSTERING_MIN_ZOOM,
      minPoints: MAP_CLUSTERING_CONFIG.SUPERCLUSTER_MIN_POINTS,
    });
  }, []);

  // 클러스터 확장 데이터를 캐싱하여 페이지 이동 후에도 유지
  const clusterExpansionCacheRef = useRef<Map<string, ClusterPhotoResponse[]>>(new Map());

  // 통합 클러스터링 계산 - mapPins와 clusterExpansionData를 한 번에 처리
  // 이전에는 이 로직이 두 개의 useMemo에서 중복되었음
  // eslint-disable-next-line react-hooks/refs -- 클러스터 캐시를 렌더 중 업데이트하기 위해 의도적으로 ref 사용
  const clusteringResult = useMemo(() => {
    const data = response.data;
    if (!data) {
      // API 로딩 중이어도 캐시된 클러스터 데이터 유지
      return {
        mapPins: [],
        clusterExpansionData: clusterExpansionCacheRef.current,
      };
    }

    // 줌레벨 < CLIENT_CLUSTERING_MIN_ZOOM: 서버 행정구역 클러스터 사용
    if (requestZoom < MAP_CLUSTERING_CONFIG.CLIENT_CLUSTERING_MIN_ZOOM) {
      const clusterPins: MapPin[] = (data.clusters ?? []).map(
        convertRegionClusterToMapPin,
      );
      return {
        mapPins: clusterPins,
        clusterExpansionData: clusterExpansionCacheRef.current,
      };
    }

    // 줌레벨 >= CLIENT_CLUSTERING_MIN_ZOOM: 클라이언트 클러스터링
    const photos = data.photos ?? [];
    if (photos.length === 0) {
      return {
        mapPins: [],
        clusterExpansionData: clusterExpansionCacheRef.current,
      };
    }

    // GeoJSON Feature 형식으로 변환 (헬퍼 함수 사용)
    const geoJsonPoints = convertPhotosToGeoJsonFeatures(photos);

    // Supercluster에 데이터 로드
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Supercluster 타입 호환을 위해 필요
    superclusterInstance.load(geoJsonPoints as any);

    // bbox 파싱 (헬퍼 함수 사용)
    const bboxValues = parseBbox(bbox ?? '');
    if (!bboxValues) {
      // bbox가 없으면 개별 핀으로 반환
      const photoPins: MapPin[] = photos.map((photo: MapPhotoResponse) => ({
        id: photo.id ?? 0,
        albumId: 0,
        latitude: photo.latitude ?? 0,
        longitude: photo.longitude ?? 0,
        imageUrl: photo.thumbnailUrl ?? '',
        imageCount: 1,
        isCluster: false,
      }));
      return {
        mapPins: photoPins,
        clusterExpansionData: new Map<string, ClusterPhotoResponse[]>(),
      };
    }

    // 클러스터 조회
    const clusteredResults = superclusterInstance.getClusters(bboxValues, zoom);

    // MapPin 형식으로 변환 (헬퍼 함수 사용)
    const mapPins = convertClusteredResultsToMapPins(
      clusteredResults,
      superclusterInstance,
      zoom,
    );

    // 클러스터별 사진 데이터 추출 (헬퍼 함수 사용)
    const newClusterData = extractClusterPhotoData(
      clusteredResults,
      superclusterInstance,
      zoom,
    );

    // 이전 캐시와 새로운 데이터 병합
    // 페이지 이동 후 돌아왔을 때도 이전 클러스터 데이터 유지
    const mergedClusterExpansionData = new Map(clusterExpansionCacheRef.current);
    newClusterData.forEach((photos, clusterId) => {
      mergedClusterExpansionData.set(clusterId, photos);
    });
    clusterExpansionCacheRef.current = mergedClusterExpansionData;

    return { mapPins, clusterExpansionData: mergedClusterExpansionData };
  }, [response.data, requestZoom, zoom, bbox ?? '', superclusterInstance]);

  // 개별 값 추출 (메모이제이션으로 불필요한 리렌더링 방지)
  const mapPins: MapPin[] = useMemo(
    () => clusteringResult?.mapPins ?? [],
    [clusteringResult],
  );

  const clusterExpansionData = useMemo(
    () =>
      clusteringResult?.clusterExpansionData ?? new Map<string, ClusterPhotoResponse[]>(),
    [clusteringResult],
  );

  return {
    response,
    mapPins,
    clusterExpansionData,
  };
};
