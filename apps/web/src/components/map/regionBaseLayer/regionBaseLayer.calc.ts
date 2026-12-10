import { MAP_REGION_CONFIG } from '@/constants/map';
import type { RegionLevel } from '@/types/map.type';
import type { RegionFeatureCollection } from '../regionPhotoLayer/regionBoundary.calc';

type BBox = [number, number, number, number];

export interface RegionLabelCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { code: string; name: string };
    geometry: { type: 'Point'; coordinates: [number, number] };
  }[];
}

export const EMPTY_REGION_COLLECTION: RegionFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

/** 줌 → 구역 단위 (백엔드 /map/me v2 와 같은 기준) */
export const getRegionLevelByZoom = (zoom: number): RegionLevel => {
  if (zoom >= MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.emd) return 'emd';
  if (zoom >= MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.sgg) return 'sgg';
  return 'sido';
};

/** 지명 하나 (경계 데이터 properties 와 같은 모양) */
export interface RegionLabelPoint {
  code: string;
  name?: string;
  lx?: number;
  ly?: number;
}

/** 이름·위치(lx, ly)로 지명 포인트를 만든다. 이름이나 위치가 없으면 제외 */
export const toLabelPointCollection = (
  points: readonly RegionLabelPoint[],
): RegionLabelCollection => ({
  type: 'FeatureCollection',
  features: points.flatMap(({ code, name, lx, ly }) =>
    name && lx !== undefined && ly !== undefined
      ? [
          {
            type: 'Feature' as const,
            properties: { code, name },
            geometry: {
              type: 'Point' as const,
              coordinates: [lx, ly] as [number, number],
            },
          },
        ]
      : [],
  ),
});

/** 경계 데이터의 라벨 위치(lx, ly)·이름으로 지명 포인트를 만든다. 이름·위치가 없는 구역은 제외 */
export const toRegionLabelCollection = (
  collection: RegionFeatureCollection,
): RegionLabelCollection =>
  toLabelPointCollection(collection.features.map(({ properties }) => properties));

/** 여러 경계 파일(시·도별 읍·면·동)을 하나로 합친다 */
export const mergeRegionCollections = (
  collections: RegionFeatureCollection[],
): RegionFeatureCollection =>
  collections.length === 0
    ? EMPTY_REGION_COLLECTION
    : {
        type: 'FeatureCollection',
        features: collections.flatMap((collection) => collection.features),
      };

const intersects = (a: BBox, b: BBox) =>
  a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

/**
 * 화면 범위와 겹치는 시·도 코드 (읍·면·동 경계 파일을 시·도별로 받기 위함)
 * @param sidoBBoxes 시·도 코드 → 경위도 bbox [west, south, east, north]
 */
export const getVisibleSidoCodes = (
  sidoBBoxes: Iterable<[string, BBox]>,
  viewBBox: BBox,
): string[] =>
  [...sidoBBoxes]
    .filter(([, bbox]) => intersects(bbox, viewBBox))
    .map(([code]) => code)
    .sort();
