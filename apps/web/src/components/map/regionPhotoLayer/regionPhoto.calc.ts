import type { MapPin } from '@/types/map.type';
import {
  getBoundaryPath,
  isPointInRegion,
  type ProjectedRegion,
} from './regionBoundary.calc';

/** 경계가 준비되어 영역으로 표시할 행정구역 클러스터 */
export interface RegionPinEntry {
  pin: MapPin;
  region: ProjectedRegion;
}

/**
 * 지도 항목(MapPin) 중 경계가 준비된 행정구역 클러스터만 영역으로 표시할 항목으로 고른다.
 * - 경계 파일 로딩 중이거나, 경계 데이터에 해당 행정구역 코드가 없거나, 로드에 실패하면 표시하지 않음
 */
export const getRegionEntries = (
  pins: MapPin[],
  regionsByPath: Map<string, Map<string, ProjectedRegion>>,
): RegionPinEntry[] =>
  pins.flatMap((pin) => {
    if (!pin.regionLevel || !pin.regionCode || !pin.clusterId) return [];
    const path = getBoundaryPath(pin.regionLevel, pin.regionCode);
    const region = regionsByPath.get(path)?.get(pin.regionCode);
    return region ? [{ pin, region }] : [];
  });

/**
 * 영역 위에 표시할 지역명과 위치
 * 바탕 지도 지명과 같은 이름·위치를 쓰도록 경계 데이터(name, lx/ly)를 우선하고,
 * 경계 데이터에 없으면 서버 응답(regionName, 대표점)을 쓴다.
 */
export const getRegionLabel = ({
  pin,
  region,
}: RegionPinEntry): { label?: string; labelLngLat: [number, number] } => ({
  label: region.name ?? pin.regionName,
  labelLngLat: region.labelLngLat ?? [pin.longitude, pin.latitude],
});

/** 경위도 좌표가 속한 영역의 지도 항목 */
export const findPinAtLngLat = (
  entries: RegionPinEntry[],
  lng: number,
  lat: number,
): MapPin | undefined =>
  entries.find(({ region }) => isPointInRegion(region, lng, lat))?.pin;
