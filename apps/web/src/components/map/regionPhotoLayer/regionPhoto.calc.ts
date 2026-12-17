import type { MapRegion } from '@/types/map.type';
import {
  getBoundaryPath,
  isPointInRegion,
  type ProjectedRegion,
} from './regionBoundary.calc';

/** 경계가 준비되어 영역으로 표시할 행정구역 클러스터 */
export interface RegionEntry {
  mapRegion: MapRegion;
  region: ProjectedRegion;
}

/**
 * 행정구역 클러스터(MapRegion) 중 경계가 준비된 것만 영역으로 표시할 항목으로 고른다.
 * - 경계 파일 로딩 중이거나, 경계 데이터에 해당 행정구역 코드가 없거나, 로드에 실패하면 표시하지 않음
 */
export const getRegionEntries = (
  mapRegions: MapRegion[],
  regionsByPath: Map<string, Map<string, ProjectedRegion>>,
): RegionEntry[] =>
  mapRegions.flatMap((mapRegion) => {
    const { regionLevel, regionCode, clusterId } = mapRegion;
    if (!regionLevel || !regionCode || !clusterId) return [];
    const region = regionsByPath
      .get(getBoundaryPath(regionLevel, regionCode))
      ?.get(regionCode);
    return region ? [{ mapRegion, region }] : [];
  });

/**
 * 영역 위에 표시할 지역명과 위치
 * 바탕 지도 지명과 같은 이름·위치를 쓰도록 경계 데이터(name, lx/ly)를 우선하고,
 * 경계 데이터에 없으면 서버 응답(regionName, 대표점)을 쓴다.
 */
export const getRegionLabel = ({
  mapRegion,
  region,
}: RegionEntry): { label?: string; labelLngLat: [number, number] } => ({
  label: region.name ?? mapRegion.regionName,
  labelLngLat: region.labelLngLat ?? [mapRegion.longitude, mapRegion.latitude],
});

/** 경위도 좌표가 속한 영역의 행정구역 클러스터 */
export const findRegionAtLngLat = (
  entries: RegionEntry[],
  lng: number,
  lat: number,
): MapRegion | undefined =>
  entries.find(({ region }) => isPointInRegion(region, lng, lat))?.mapRegion;
