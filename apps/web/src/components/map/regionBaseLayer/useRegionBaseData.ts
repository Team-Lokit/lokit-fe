import { useEffect, useMemo, useState } from 'react';
import { useMap } from 'react-map-gl/mapbox';
import { useQueries, useQuery } from '@tanstack/react-query';
import { MAP_REGION_CONFIG } from '@/constants/map';
import type { RegionLevel } from '@/types/map.type';
import type {
  ProjectedRegion,
  RegionFeatureCollection,
} from '../regionPhotoLayer/regionBoundary.calc';
import {
  getRegionBoundaryQueryOptions,
  type RegionBoundaryData,
} from '../regionPhotoLayer/useRegionBoundaries';
import {
  EMPTY_REGION_COLLECTION,
  getRegionLevelByZoom,
  getVisibleSidoCodes,
  mergeRegionCollections,
} from './regionBaseLayer.calc';

interface BaseView {
  level: RegionLevel;
  /** 읍·면·동 단계에서 화면에 걸친 시·도 코드 */
  emdSidoCodes: string[];
}

/** 받은 읍·면·동 파일만 모은다. (모듈 상수로 두어 useQueries 결과 메모이제이션이 유지되게 한다) */
const collectLoaded = (results: { data?: RegionBoundaryData }[]) =>
  results.flatMap((result) => (result.data ? [result.data.collection] : []));

const isSameView = (a: BaseView, b: BaseView) =>
  a.level === b.level && a.emdSidoCodes.join('|') === b.emdSidoCodes.join('|');

/**
 * 바탕 지도에 그릴 구역 단위별 경계 데이터
 * - 시·도: 항상
 * - 시·군·구: 시·군·구 단계 이상으로 확대했을 때부터
 * - 읍·면·동: 읍·면·동 단계에서 화면에 걸친 시·도 파일만
 *
 * 사진 영역과 같은 쿼리를 써서 이미 받은 파일은 다시 받지 않는다.
 */
export const useRegionBaseData = (): Record<RegionLevel, RegionFeatureCollection> => {
  const { current: mapRef } = useMap();
  const [view, setView] = useState<BaseView>({ level: 'sido', emdSidoCodes: [] });

  const { data: sido } = useQuery(
    getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.sido),
  );
  const { data: sgg } = useQuery({
    ...getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.sgg),
    enabled: view.level !== 'sido',
  });
  const emdCollections = useQueries({
    queries: view.emdSidoCodes.map((code) =>
      getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.emd(code)),
    ),
    combine: collectLoaded,
  });

  const sidoBBoxes = useMemo(
    () =>
      sido
        ? [...sido.regions.values()].map((region): [string, ProjectedRegion['bbox']] => [
            region.code,
            region.bbox,
          ])
        : [],
    [sido],
  );

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    const update = () => {
      const level = getRegionLevelByZoom(map.getZoom());
      const bounds = map.getBounds();
      const emdSidoCodes =
        level === 'emd' && bounds
          ? getVisibleSidoCodes(sidoBBoxes, [
              bounds.getWest(),
              bounds.getSouth(),
              bounds.getEast(),
              bounds.getNorth(),
            ])
          : [];
      const next = { level, emdSidoCodes };
      setView((prev) => (isSameView(prev, next) ? prev : next));
    };

    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
    };
  }, [mapRef, sidoBBoxes]);

  const emd = useMemo(() => mergeRegionCollections(emdCollections), [emdCollections]);

  return {
    sido: sido?.collection ?? EMPTY_REGION_COLLECTION,
    sgg: sgg?.collection ?? EMPTY_REGION_COLLECTION,
    emd,
  };
};
