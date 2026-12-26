'use client';

import type { MapViewHandle } from '@/components/map/MapView';
import { LocationState } from '@/types/map.type';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LOCATION } from '../constants';
import { useRestoredMapView } from './useRestoredMapView';

/**
 * 지도를 움직이는 동안 뷰 상태(→ 사진 API 호출)를 늦추는 시간
 * 이동이 끝나면(moveend) 기다리지 않고 바로 반영하므로, 손가락을 멈추고 있을 때만 이 시간이 쓰인다.
 */
const VIEW_STATE_DEBOUNCE_MS = 150;

const isSameViewState = (a: LocationState, b: LocationState) =>
  a.longitude === b.longitude && a.latitude === b.latitude && a.zoom === b.zoom;

interface UseMapRouteViewStateReturn {
  viewState: LocationState;
  mapViewRef: React.RefObject<MapViewHandle | null>;
  handleViewStateChange: (newViewState: LocationState) => void;
  /** 기다리고 있는 뷰 상태를 바로 반영 (지도 이동이 끝났을 때 호출) */
  flushViewStateChange: () => void;
  /** 떠나기 직전의 위치·줌으로 시작했는지 여부 */
  isViewRestored: boolean;
  /** 돌아왔을 때 복원할 수 있도록 현재 위치·줌을 저장 (다른 페이지로 이동하기 직전에 호출) */
  saveViewForReturn: () => void;
}

/**
 * 지도 뷰 상태를 관리하는 커스텀 훅
 * - 사진 상세·다른 앨범에서 돌아오면 떠나기 직전의 위치·줌으로 시작 (앨범별로 기억)
 * - 뷰 상태 변경 시 debounce 적용 (API 호출 빈도 제한), 이동이 끝나면 바로 반영
 */
export const useMapRouteViewState = (): UseMapRouteViewStateReturn => {
  const { restoredView, trackView, saveViewForReturn } = useRestoredMapView();
  const [viewState, setViewState] = useState<LocationState>(
    restoredView ?? DEFAULT_LOCATION,
  );
  const mapViewRef = useRef<MapViewHandle>(null);
  const viewStateChangeTimerRef = useRef<NodeJS.Timeout | null>(null);
  // 디바운스로 기다리고 있는 뷰 상태
  const pendingViewStateRef = useRef<LocationState | null>(null);

  const flushViewStateChange = useCallback(() => {
    if (viewStateChangeTimerRef.current) {
      clearTimeout(viewStateChangeTimerRef.current);
      viewStateChangeTimerRef.current = null;
    }

    const pending = pendingViewStateRef.current;
    if (!pending) return;
    pendingViewStateRef.current = null;

    // 값이 실제로 변경된 경우에만 업데이트
    setViewState((prevState) =>
      prevState && isSameViewState(prevState, pending) ? prevState : pending,
    );
  }, []);

  const handleViewStateChange = useCallback(
    (newViewState: LocationState) => {
      trackView(newViewState);
      pendingViewStateRef.current = newViewState;

      if (viewStateChangeTimerRef.current) {
        clearTimeout(viewStateChangeTimerRef.current);
      }
      viewStateChangeTimerRef.current = setTimeout(
        flushViewStateChange,
        VIEW_STATE_DEBOUNCE_MS,
      );
    },
    [trackView, flushViewStateChange],
  );

  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (viewStateChangeTimerRef.current) {
        clearTimeout(viewStateChangeTimerRef.current);
      }
    };
  }, []);

  return {
    viewState,
    mapViewRef,
    handleViewStateChange,
    flushViewStateChange,
    isViewRestored: restoredView !== null,
    saveViewForReturn,
  };
};
