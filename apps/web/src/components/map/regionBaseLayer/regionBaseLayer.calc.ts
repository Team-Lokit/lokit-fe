import { MAP_REGION_CONFIG } from '@/constants/map';
import type { RegionLevel } from '@/types/map.type';
import {
  isPointInRegion,
  type ProjectedRegion,
  type RegionFeatureCollection,
} from '../regionPhotoLayer/regionBoundary.calc';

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

/**
 * 구역의 상위 구역 코드 (포커싱 구역 판단용)
 * - 시·군·구 → 시·도 (코드 앞 2자리)
 * - 읍·면·동 → 시·군·구 (코드 앞 5자리)
 *   구가 있는 시(수원시 등)의 읍·면·동은 앞 5자리가 구 코드(41111)라 경계 데이터에 없으므로,
 *   끝자리를 0 으로 바꾼 시 코드(41110)를 쓴다.
 * @param sggCodes 경계 데이터에 있는 시·군·구 코드
 * @returns 시·도는 상위 구역이 없으므로 null
 */
export const getParentRegionCode = (
  level: RegionLevel,
  code: string,
  sggCodes: ReadonlySet<string>,
): string | null => {
  if (level === 'sgg') return code.slice(0, 2);
  if (level === 'emd') {
    const sggCode = code.slice(0, 5);
    return sggCodes.has(sggCode) ? sggCode : `${code.slice(0, 4)}0`;
  }
  return null;
};

/** 화면(width × height)을 cols × rows 칸으로 나눈 각 칸의 가운데 점 [x, y] */
export const getGridSamplePoints = (
  width: number,
  height: number,
  cols: number,
  rows: number,
): [number, number][] =>
  Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col): [number, number] => [
      ((col + 0.5) * width) / cols,
      ((row + 0.5) * height) / rows,
    ]),
  ).flat();

/**
 * 화면에서 가장 넓게 보이는 상위 구역 코드
 * 화면에 고르게 찍은 점이 어느 구역에 떨어지는지 세어, 점이 가장 많은 상위 구역을 고른다.
 * @param points 화면 샘플 점의 경위도 [경도, 위도]
 * @returns 구역에 떨어진 점이 없으면 (바다만 보이면) null
 */
export const findFocusedParentCode = (
  points: readonly [number, number][],
  regions: Iterable<ProjectedRegion>,
  getParent: (code: string) => string | null,
): string | null => {
  const regionList = [...regions];
  const counts = new Map<string, number>();
  let focused: string | null = null;
  let maxCount = 0;

  points.forEach(([lng, lat]) => {
    const region = regionList.find((candidate) => isPointInRegion(candidate, lng, lat));
    const parent = region && getParent(region.code);
    if (!parent) return;
    const count = (counts.get(parent) ?? 0) + 1;
    counts.set(parent, count);
    if (count > maxCount) {
      maxCount = count;
      focused = parent;
    }
  });

  return focused;
};

/** 상위 구역이 포커싱된 구역인 구역 코드 */
export const getFocusedRegionCodes = (
  collection: RegionFeatureCollection,
  focusedParentCode: string,
  getParent: (code: string) => string | null,
): string[] =>
  collection.features
    .map(({ properties }) => properties.code)
    .filter((code) => getParent(code) === focusedParentCode);

/**
 * 포커싱을 아직 계산하지 않은 단계는 모든 구역을 어둡게 칠한다
 * (계산이 끝나면 포커싱 구역만 밝아지므로, 밝았다가 어두워지는 것보다 자연스럽다)
 */
const NONE_FOCUSED: string[] = [];

/**
 * 단계별 레이어에 적용할 포커싱 구역 코드
 * - null: 모든 구역이 포커싱 (밝게)
 * - 빈 배열: 포커싱 구역 없음 (모두 어둡게)
 *
 * @param focusedLevel 포커싱을 계산한 단계
 * @param focusedCodes 계산한 단계의 포커싱 구역 코드
 */
export const getLayerFocusedCodes = (
  level: RegionLevel,
  focusedLevel: RegionLevel,
  focusedCodes: string[] | null,
): string[] | null => {
  // 시·도는 상위 구역이 전국 하나라 계산 없이 항상 모두 포커싱
  if (level === 'sido') return null;
  return level === focusedLevel ? focusedCodes : NONE_FOCUSED;
};
