import { useEffect, useState } from 'react';
import { useMap } from 'react-map-gl/mapbox';
import { MAP_BASE_STYLE } from '@/constants/map';
import type { RegionLevel } from '@/types/map.type';
import type { ProjectedRegion } from '../regionPhotoLayer/regionBoundary.calc';
import {
  findFocusedParentCode,
  getGridSamplePoints,
  getParentRegionCode,
  getRegionLevelByZoom,
} from './regionBaseLayer.calc';

export interface FocusedParentRegion {
  /** 계산할 때의 구역 단위 */
  level: RegionLevel;
  /** 화면에서 가장 넓게 보이는 상위 구역 코드. 시·도 단계이거나 바다만 보이면 null */
  code: string | null;
}

const isSameFocus = (a: FocusedParentRegion, b: FocusedParentRegion) =>
  a.level === b.level && a.code === b.code;

/**
 * 포커싱된 상위 구역 (화면에서 가장 넓게 보이는 상위 구역)
 * - 시·군·구 단계: 시·도 (예: 경기도가 가장 넓게 보이면 경기도)
 * - 읍·면·동 단계: 시·군·구
 * - 시·도 단계: 상위 구역이 전국 하나이므로 없음 (모든 시·도가 포커싱)
 *
 * 지도 이동이 끝날 때, 그리고 경계 데이터가 새로 들어왔을 때 다시 계산한다.
 */
export const useFocusedParentRegion = (
  regions: Record<RegionLevel, ProjectedRegion[]>,
  sggCodes: ReadonlySet<string>,
): FocusedParentRegion => {
  const { current: mapRef } = useMap();
  const [focus, setFocus] = useState<FocusedParentRegion>({ level: 'sido', code: null });

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    const update = () => {
      const level = getRegionLevelByZoom(map.getZoom());
      let code: string | null = null;
      if (level !== 'sido') {
        const { clientWidth, clientHeight } = map.getCanvas();
        const { cols, rows } = MAP_BASE_STYLE.FOCUS_SAMPLE_GRID;
        const points = getGridSamplePoints(clientWidth, clientHeight, cols, rows).map(
          (point): [number, number] => {
            const { lng, lat } = map.unproject(point);
            return [lng, lat];
          },
        );
        code = findFocusedParentCode(points, regions[level], (regionCode) =>
          getParentRegionCode(level, regionCode, sggCodes),
        );
      }
      const next = { level, code };
      setFocus((prev) => (isSameFocus(prev, next) ? prev : next));
    };

    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
    };
  }, [mapRef, regions, sggCodes]);

  return focus;
};
