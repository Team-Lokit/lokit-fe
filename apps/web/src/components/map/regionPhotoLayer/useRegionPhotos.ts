import { useCallback, useMemo } from 'react';
import type { MapMouseEvent } from 'react-map-gl/mapbox';
import type { MapPin } from '@/types/map.type';
import type { RegionPhoto } from './RegionPhotoLayer';
import { findPinAtLngLat, getRegionEntries, getRegionLabel } from './regionPhoto.calc';
import { useRegionBoundaries } from './useRegionBoundaries';

interface UseRegionPhotosReturn {
  /** 영역(행정구역 경계 모양)으로 표시할 사진 (경계 데이터가 준비된 행정구역 클러스터) */
  regionPhotos: RegionPhoto[];
  /** 영역 클릭 판정 */
  handleRegionClick: (event: MapMouseEvent) => void;
}

/** 지도 항목을 영역으로 표시하고 클릭 판정을 준비한다. */
export const useRegionPhotos = (
  pins: MapPin[],
  onPinClick: (pin: MapPin) => void,
): UseRegionPhotosReturn => {
  const { regionsByPath } = useRegionBoundaries(pins);

  const regionEntries = useMemo(
    () => getRegionEntries(pins, regionsByPath),
    [pins, regionsByPath],
  );

  const regionPhotos: RegionPhoto[] = useMemo(
    () =>
      regionEntries.map(({ pin, region }) => ({
        key: pin.clusterId ?? String(pin.id),
        region,
        imageUrl: pin.imageUrl,
        ...getRegionLabel({ pin, region }),
      })),
    [regionEntries],
  );

  const handleRegionClick = useCallback(
    (event: MapMouseEvent) => {
      const pin = findPinAtLngLat(regionEntries, event.lngLat.lng, event.lngLat.lat);
      if (pin) onPinClick(pin);
    },
    [regionEntries, onPinClick],
  );

  return { regionPhotos, handleRegionClick };
};
