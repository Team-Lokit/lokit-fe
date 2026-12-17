import { useEffect, useState } from 'react';
import { useMap } from 'react-map-gl/mapbox';
import type { Map as MapboxMap } from 'mapbox-gl';
import { MAP_BASE_STYLE } from '@/constants/map';

/** 우리가 추가하는 바탕 레이어 id prefix (기본 레이어 정리 대상에서 제외) */
export const REGION_BASE_LAYER_PREFIX = 'region-base-';

const isWaterFillLayer = (layer: { type: string; 'source-layer'?: string }) =>
  layer.type === 'fill' && layer['source-layer'] === 'water';

/**
 * 스타일 레이어 목록. 스타일이 아직 로딩 중이면 null
 * (Mapbox v3 의 getStyle 은 로딩 중에 호출하면 'Style is not done loading' 에러를 던진다)
 */
const getLoadedStyleLayers = (map: MapboxMap) => {
  try {
    const layers = map.getStyle()?.layers;
    return layers?.length ? layers : null;
  } catch {
    return null;
  }
};

/**
 * Mapbox 기본 스타일을 무채색 바탕으로 정리한다.
 * - background: 주변 땅 색 (북한, 주변국)
 * - 물(water fill): 바다·강 색
 * - 그 외 기본 레이어(도로, 건물, POI, 지명 등): 숨김
 *
 * Mapbox Studio 스타일은 운영과 공유하므로 수정하지 않고, 코드에서 정리한다.
 * @returns waterLayerId: 행정구역 면을 물 아래에 깔기 위한 beforeId (없으면 undefined)
 */
const simplifyBaseStyle = (
  map: MapboxMap,
  layers: NonNullable<ReturnType<MapboxMap['getStyle']>>['layers'],
) => {
  let waterLayerId: string | undefined;
  layers.forEach((layer) => {
    if (layer.id.startsWith(REGION_BASE_LAYER_PREFIX)) return;

    if (layer.type === 'background') {
      map.setPaintProperty(
        layer.id,
        'background-color',
        MAP_BASE_STYLE.CONTEXT_LAND_COLOR,
      );
      return;
    }
    if (isWaterFillLayer(layer)) {
      waterLayerId ??= layer.id;
      map.setPaintProperty(layer.id, 'fill-color', MAP_BASE_STYLE.WATER_COLOR);
      map.setLayoutProperty(layer.id, 'visibility', 'visible');
      return;
    }
    map.setLayoutProperty(layer.id, 'visibility', 'none');
  });
  return { waterLayerId };
};

export const useSimplifiedBaseStyle = () => {
  const { current: mapRef } = useMap();
  const [state, setState] = useState<{ ready: boolean; waterLayerId?: string }>({
    ready: false,
  });

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    // 스타일 로딩이 끝나 레이어 목록을 읽을 수 있을 때 한 번만 적용한다
    const tryApply = () => {
      const layers = getLoadedStyleLayers(map);
      if (!layers) return false;
      setState({ ready: true, ...simplifyBaseStyle(map, layers) });
      return true;
    };

    if (tryApply()) return;
    const handleStyleData = () => {
      if (tryApply()) map.off('styledata', handleStyleData);
    };
    map.on('styledata', handleStyleData);
    return () => {
      map.off('styledata', handleStyleData);
    };
  }, [mapRef]);

  return state;
};
