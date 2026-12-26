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
  results.flatMap((result) => (result.data ? [result.data] : []));

const EMPTY_REGIONS: ProjectedRegion[] = [];
const EMPTY_CODES: ReadonlySet<string> = new Set();

export interface RegionBaseData {
  /** 구역 단위별 경계 GeoJSON (바탕 지도 레이어용) */
  collections: Record<RegionLevel, RegionFeatureCollection>;
  /** 구역 단위별 투영된 경계 (포커싱 구역 판단용) */
  regions: Record<RegionLevel, ProjectedRegion[]>;
  /** 경계 데이터에 있는 시·군·구 코드 (읍·면·동의 상위 구역 판단용) */
  sggCodes: ReadonlySet<string>;
}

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
export const useRegionBaseData = (): RegionBaseData => {
  const { current: mapRef } = useMap();
  const [view, setView] = useState<BaseView>({ level: 'sido', emdSidoCodes: [] });

  const { data: sido } = useQuery(
    getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.sido),
  );
  const { data: sgg } = useQuery({
    ...getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.sgg),
    enabled: view.level !== 'sido',
  });
  const emdData = useQueries({
    queries: view.emdSidoCodes.map((code) =>
      getRegionBoundaryQueryOptions(MAP_REGION_CONFIG.BOUNDARY_PATH.emd(code)),
    ),
    combine: collectLoaded,
  });

  const sidoRegions = useMemo(
    () => (sido ? [...sido.regions.values()] : EMPTY_REGIONS),
    [sido],
  );
  const sidoBBoxes = useMemo(
    () =>
      sidoRegions.map((region): [string, ProjectedRegion['bbox']] => [
        region.code,
        region.bbox,
      ]),
    [sidoRegions],
  );

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    // 마지막으로 반영한 줌 단계. 줌하는 동안 단계가 바뀌었는지 판단한다
    let lastLevel: RegionLevel | null = null;

    const update = () => {
      const level = getRegionLevelByZoom(map.getZoom());
      lastLevel = level;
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

    // 줌 단계가 바뀌는 순간 새 단계의 경계 파일을 바로 받기 시작한다
    // (이동이 끝날 때까지 기다리면 그동안 새 단계의 구역과 포커싱을 그릴 데이터가 없다)
    const handleZoom = () => {
      if (getRegionLevelByZoom(map.getZoom()) !== lastLevel) update();
    };

    update();
    map.on('zoom', handleZoom);
    map.on('moveend', update);
    return () => {
      map.off('zoom', handleZoom);
      map.off('moveend', update);
    };
  }, [mapRef, sidoBBoxes]);

  const emdCollection = useMemo(
    () => mergeRegionCollections(emdData.map((data) => data.collection)),
    [emdData],
  );
  const emdRegions = useMemo(
    () => emdData.flatMap((data) => [...data.regions.values()]),
    [emdData],
  );
  const sggRegions = useMemo(
    () => (sgg ? [...sgg.regions.values()] : EMPTY_REGIONS),
    [sgg],
  );
  const sggCodes = useMemo(
    () => (sgg ? new Set(sgg.regions.keys()) : EMPTY_CODES),
    [sgg],
  );

  const collections = useMemo(
    () => ({
      sido: sido?.collection ?? EMPTY_REGION_COLLECTION,
      sgg: sgg?.collection ?? EMPTY_REGION_COLLECTION,
      emd: emdCollection,
    }),
    [sido, sgg, emdCollection],
  );
  const regions = useMemo(
    () => ({ sido: sidoRegions, sgg: sggRegions, emd: emdRegions }),
    [sidoRegions, sggRegions, emdRegions],
  );

  return { collections, regions, sggCodes };
};
