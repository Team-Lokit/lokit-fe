import { useCallback, useMemo } from 'react';
import type { MapMouseEvent } from 'react-map-gl/mapbox';
import type { MapRegion } from '@/types/map.type';
import type { RegionPhoto } from './RegionPhotoLayer';
import { findRegionAtLngLat, getRegionEntries, getRegionLabel } from './regionPhoto.calc';
import { useRegionBoundaries } from './useRegionBoundaries';

interface UseRegionPhotosReturn {
  /** 영역(행정구역 경계 모양)으로 표시할 사진 (경계 데이터가 준비된 행정구역 클러스터) */
  regionPhotos: RegionPhoto[];
  /** 영역 클릭 판정 */
  handleRegionClick: (event: MapMouseEvent) => void;
}

/** 행정구역 클러스터를 영역으로 표시하고 클릭 판정을 준비한다. */
export const useRegionPhotos = (
  mapRegions: MapRegion[],
  onRegionClick: (mapRegion: MapRegion) => void,
): UseRegionPhotosReturn => {
  const { regionsByPath } = useRegionBoundaries(mapRegions);

  const regionEntries = useMemo(
    () => getRegionEntries(mapRegions, regionsByPath),
    [mapRegions, regionsByPath],
  );

  const regionPhotos: RegionPhoto[] = useMemo(
    () =>
      regionEntries.map(({ mapRegion, region }) => ({
        key: mapRegion.clusterId,
        region,
        imageUrl: mapRegion.imageUrl,
        ...getRegionLabel({ mapRegion, region }),
      })),
    [regionEntries],
  );

  const handleRegionClick = useCallback(
    (event: MapMouseEvent) => {
      const mapRegion = findRegionAtLngLat(
        regionEntries,
        event.lngLat.lng,
        event.lngLat.lat,
      );
      if (mapRegion) onRegionClick(mapRegion);
    },
    [regionEntries, onRegionClick],
  );

  return { regionPhotos, handleRegionClick };
};
