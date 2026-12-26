'use client';

import { useMemo } from 'react';
import { Layer, Source } from 'react-map-gl/mapbox';
import type {
  ExpressionSpecification,
  FillLayerSpecification,
  FilterSpecification,
  SymbolLayerSpecification,
} from 'mapbox-gl';
import { MAP_BASE_STYLE, MAP_REGION_CONFIG } from '@/constants/map';
import type { RegionLevel } from '@/types/map.type';
import type { RegionFeatureCollection } from '../regionPhotoLayer/regionBoundary.calc';
import {
  getFocusedRegionCodes,
  getLayerFocusedCodes,
  getParentRegionCode,
  toLabelPointCollection,
  toRegionLabelCollection,
} from './regionBaseLayer.calc';
import { useBaseMapReady } from './useBaseMapReady';
import { useFocusedParentRegion } from './useFocusedParentRegion';
import { useRegionBaseData } from './useRegionBaseData';
import {
  REGION_BASE_LAYER_PREFIX,
  useSimplifiedBaseStyle,
} from './useSimplifiedBaseStyle';

/** 구역 단위별로 보이는 줌 범위 (Mapbox 레이어 minzoom/maxzoom) */
const LEVEL_ZOOM_RANGE: Record<RegionLevel, { minzoom?: number; maxzoom?: number }> = {
  sido: { maxzoom: MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.sgg },
  sgg: {
    minzoom: MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.sgg,
    maxzoom: MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.emd,
  },
  emd: { minzoom: MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.emd },
};

const LEVELS: RegionLevel[] = ['sido', 'sgg', 'emd'];

/**
 * 행정구역 면을 물 아래에 깔 단계 (강이 면 위로 보이도록)
 * 시·도 단계는 줌이 낮아 Mapbox 바다 데이터에서 작은 섬(울릉도 등)이 빠지므로,
 * 면을 물 위에 그려 섬이 가려지지 않게 한다. (이 줌에서는 강도 거의 보이지 않는다)
 */
const FILL_BELOW_WATER: Record<RegionLevel, boolean> = {
  sido: false,
  sgg: true,
  emd: true,
};

interface LevelLayersProps {
  level: RegionLevel;
  collection: RegionFeatureCollection;
  /** 행정구역 면을 이 레이어(물) 아래에 깐다 */
  fillBeforeId?: string;
  /** 지명 필터 (사진 영역 구역 제외) */
  labelFilter: FilterSpecification;
  /** 포커싱된 구역 코드. null 이면 모든 구역이 포커싱 (시·도 단계 등), 빈 배열이면 모두 어둡게 */
  focusedCodes: string[] | null;
}

/** 지명 글자 스타일 */
const LABEL_LAYOUT = {
  'text-field': ['get', 'name'],
  // 글자는 localFontFamily(Pretendard)로 그린다. 이름은 굵기 판별용
  'text-font': ['Pretendard Bold'],
  'text-size': MAP_BASE_STYLE.LABEL_SIZE,
  'text-letter-spacing': -0.02,
} satisfies SymbolLayerSpecification['layout'];

/** 포커싱 여부에 따라 값을 고르는 식. focusedCodes 가 null 이면 모든 구역이 포커싱 */
const byFocus = (
  focusedCodes: string[] | null,
  focused: string,
  other: string,
): string | ExpressionSpecification =>
  focusedCodes
    ? ['case', ['in', ['get', 'code'], ['literal', focusedCodes]], focused, other]
    : focused;

const getFillPaint = (
  focusedCodes: string[] | null,
): FillLayerSpecification['paint'] => ({
  'fill-color': byFocus(
    focusedCodes,
    MAP_BASE_STYLE.FOCUSED_REGION_FILL_COLOR,
    MAP_BASE_STYLE.REGION_FILL_COLOR,
  ),
});

/** 포커싱된 구역 이름은 밝은 글자색, 그 외 구역 이름은 어두운 글자색 */
const getLabelPaint = (
  focusedCodes: string[] | null,
): SymbolLayerSpecification['paint'] => ({
  'text-color': byFocus(
    focusedCodes,
    MAP_BASE_STYLE.FOCUSED_LABEL_COLOR,
    MAP_BASE_STYLE.LABEL_COLOR,
  ),
});

/** 시·도 단계는 모든 구역이 포커싱 */
const ALL_FOCUSED_LABEL_PAINT = getLabelPaint(null);
const LevelLayers = ({
  level,
  collection,
  fillBeforeId,
  labelFilter,
  focusedCodes,
}: LevelLayersProps) => {
  const labels = useMemo(() => toRegionLabelCollection(collection), [collection]);
  const fillPaint = useMemo(() => getFillPaint(focusedCodes), [focusedCodes]);
  const labelPaint = useMemo(() => getLabelPaint(focusedCodes), [focusedCodes]);
  const id = `${REGION_BASE_LAYER_PREFIX}${level}`;
  const zoomRange = LEVEL_ZOOM_RANGE[level];

  return (
    <>
      <Source id={id} type="geojson" data={collection}>
        <Layer
          id={`${id}-fill`}
          type="fill"
          beforeId={fillBeforeId}
          paint={fillPaint}
          {...zoomRange}
        />
        <Layer
          id={`${id}-line`}
          type="line"
          paint={{
            'line-color': MAP_BASE_STYLE.REGION_LINE_COLOR,
            'line-width': MAP_BASE_STYLE.REGION_LINE_WIDTH,
          }}
          layout={{ 'line-join': 'round' }}
          {...zoomRange}
        />
      </Source>
      <Source id={`${id}-label`} type="geojson" data={labels}>
        <Layer
          id={`${id}-label`}
          type="symbol"
          filter={labelFilter}
          layout={LABEL_LAYOUT}
          paint={labelPaint}
          {...zoomRange}
        />
      </Source>
    </>
  );
};

const SIDO_ISLAND_LABELS = toLabelPointCollection(MAP_BASE_STYLE.SIDO_ISLAND_LABELS);
const SIDO_ISLAND_LABEL_ID = `${REGION_BASE_LAYER_PREFIX}sido-island-label`;

/**
 * 시·도 단계 섬 지명 (울릉도 등)
 * 줌이 낮으면 섬이 작아 글자가 섬을 덮으므로, 섬 아래에 붙여 그린다.
 */
const SidoIslandLabels = () => (
  <Source id={SIDO_ISLAND_LABEL_ID} type="geojson" data={SIDO_ISLAND_LABELS}>
    <Layer
      id={SIDO_ISLAND_LABEL_ID}
      type="symbol"
      layout={{ ...LABEL_LAYOUT, 'text-anchor': 'top', 'text-offset': [0, 0.4] }}
      paint={ALL_FOCUSED_LABEL_PAINT}
      {...LEVEL_ZOOM_RANGE.sido}
    />
  </Source>
);

interface RegionBaseLayerProps {
  /**
   * 지명을 그리지 않을 구역 코드 (사진 영역)
   * 사진 영역 위에는 같은 이름을 흰 글씨로 따로 그리므로 바탕 지명은 숨긴다.
   */
  hiddenLabelCodes?: string[];
  /** 바탕 지도가 화면에 다 그려졌을 때 한 번 호출 */
  onReady?: () => void;
}

/**
 * 무채색 행정구역 바탕 지도
 * Mapbox 기본 레이어를 정리하고, 현재 줌 단계의 행정구역 면·경계선·지명을 경계 데이터로 그린다.
 * 화면에서 가장 넓게 보이는 상위 구역(포커싱 구역)에 속한 구역은 밝게, 그 외 구역은 어둡게 칠한다.
 */
const RegionBaseLayer = ({ hiddenLabelCodes = [], onReady }: RegionBaseLayerProps) => {
  const { ready, waterLayerId } = useSimplifiedBaseStyle();
  useBaseMapReady(ready, onReady);
  const { collections, regions, sggCodes } = useRegionBaseData();
  const focus = useFocusedParentRegion(regions, sggCodes);

  // 포커싱 상위 구역에 속한 구역 코드 (계산한 단계의 레이어에만 적용)
  const focusedCodes = useMemo(() => {
    const { level, code } = focus;
    if (!code) return null;
    return getFocusedRegionCodes(collections[level], code, (regionCode) =>
      getParentRegionCode(level, regionCode, sggCodes),
    );
  }, [focus, collections, sggCodes]);

  // 구역 구성이 같으면 같은 필터를 유지해서 레이어 갱신을 줄인다
  const hiddenLabelKey = [...hiddenLabelCodes].sort().join('|');
  const labelFilter = useMemo<FilterSpecification>(
    () => [
      '!',
      [
        'in',
        ['get', 'code'],
        ['literal', hiddenLabelKey ? hiddenLabelKey.split('|') : []],
      ],
    ],
    [hiddenLabelKey],
  );

  if (!ready) return null;

  return (
    <>
      {LEVELS.map((level) => (
        <LevelLayers
          key={level}
          level={level}
          collection={collections[level]}
          fillBeforeId={FILL_BELOW_WATER[level] ? waterLayerId : undefined}
          labelFilter={labelFilter}
          focusedCodes={getLayerFocusedCodes(level, focus.level, focusedCodes)}
        />
      ))}
      <SidoIslandLabels />
    </>
  );
};

export default RegionBaseLayer;
