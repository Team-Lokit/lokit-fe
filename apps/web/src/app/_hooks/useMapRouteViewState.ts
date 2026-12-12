'use client';

import type { MapViewHandle } from '@/components/map/MapView';
import { LocationState } from '@/types/map.type';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LOCATION } from '../constants';
import { useRestoredMapView } from './useRestoredMapView';

interface UseMapRouteViewStateReturn {
  viewState: LocationState;
  mapViewRef: React.RefObject<MapViewHandle | null>;
  handleViewStateChange: (newViewState: LocationState) => void;
  /** 떠나기 직전의 위치·줌으로 시작했는지 여부 */
  isViewRestored: boolean;
  /** 돌아왔을 때 복원할 수 있도록 현재 위치·줌을 저장 (다른 페이지로 이동하기 직전에 호출) */
  saveViewForReturn: () => void;
}

/**
 * 지도 뷰 상태를 관리하는 커스텀 훅
 * - 사진 상세·다른 앨범에서 돌아오면 떠나기 직전의 위치·줌으로 시작 (앨범별로 기억)
 * - 뷰 상태 변경 시 debounce 적용 (API 호출 빈도 제한)
 */
export const useMapRouteViewState = (): UseMapRouteViewStateReturn => {
  const { restoredView, trackView, saveViewForReturn } = useRestoredMapView();
  const [viewState, setViewState] = useState<LocationState>(
    restoredView ?? DEFAULT_LOCATION,
  );
  const mapViewRef = useRef<MapViewHandle>(null);
  const viewStateChangeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 지도 이동 시 debounce 적용 (500ms)으로 API 호출 빈도 제한
  const handleViewStateChange = useCallback(
    (newViewState: LocationState) => {
      trackView(newViewState);

      // 기존 타이머 취소
      if (viewStateChangeTimerRef.current) {
        clearTimeout(viewStateChangeTimerRef.current);
      }

      // 새로운 타이머 설정 (500ms 후에 viewState 업데이트)
      viewStateChangeTimerRef.current = setTimeout(() => {
        setViewState((prevState) => {
          // 값이 실제로 변경된 경우에만 업데이트
          if (
            !prevState ||
            prevState.longitude !== newViewState.longitude ||
            prevState.latitude !== newViewState.latitude ||
            prevState.zoom !== newViewState.zoom
          ) {
            return newViewState;
          }
          return prevState;
        });
      }, 500);
    },
    [trackView],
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
    isViewRestored: restoredView !== null,
    saveViewForReturn,
  };
};
