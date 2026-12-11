import { useEffect } from 'react';
import { useMap } from 'react-map-gl/mapbox';

/** 지도가 그리기를 끝냈다는 신호(idle)가 오지 않을 때를 대비한 최대 대기 시간 */
const READY_FALLBACK_MS = 2000;

/**
 * 바탕 지도가 화면에 다 그려진 시점을 한 번 알린다.
 * 기본 스타일 정리와 행정구역 레이어 추가가 반영되어 그리기가 끝날 때(idle)까지 기다린다.
 * @param isStyleReady - 기본 스타일 정리가 끝났는지 (useSimplifiedBaseStyle 의 ready)
 */
export const useBaseMapReady = (isStyleReady: boolean, onReady?: () => void) => {
  const { current: mapRef } = useMap();

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!isStyleReady || !map || !onReady) return;

    let isNotified = false;
    const notify = () => {
      if (isNotified) return;
      isNotified = true;
      onReady();
    };
    map.once('idle', notify);
    const fallbackTimer = setTimeout(notify, READY_FALLBACK_MS);
    return () => {
      map.off('idle', notify);
      clearTimeout(fallbackTimer);
    };
  }, [isStyleReady, mapRef, onReady]);
};
