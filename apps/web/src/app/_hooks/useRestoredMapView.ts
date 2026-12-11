'use client';

import { useDefaultAlbumId } from '@/hooks/useDefaultAlbumId';
import { LocationState } from '@/types/map.type';
import {
  clearMapView,
  getMapViewKey,
  readMapView,
  saveMapView,
} from '@/utils/mapViewStorage';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { extractAlbumIdFromPath } from '../_utils/mapRoute.calc';

interface UseRestoredMapViewReturn {
  /** 떠나기 직전에 저장해 둔 위치·줌 (없으면 null) */
  restoredView: LocationState | null;
  /** 지도 위치·줌이 바뀔 때마다 호출해 최신 값을 기억 */
  trackView: (view: LocationState) => void;
  /** 돌아왔을 때 복원할 수 있도록 현재 위치·줌을 저장 (다른 페이지로 이동하기 직전에 호출) */
  saveViewForReturn: () => void;
}

/**
 * 지도 화면을 떠났다가 돌아왔을 때 보던 위치·줌을 복원하기 위한 커스텀 훅
 * - 앨범별로 기억 (홈과 기본 앨범은 같은 전체사진으로 취급)
 * - 복원은 한 번만: 새로고침이나 다른 경로로 진입했을 땐 저장값 없이 시작
 */
export const useRestoredMapView = (): UseRestoredMapViewReturn => {
  const pathname = usePathname();
  const defaultAlbumId = useDefaultAlbumId();
  const viewKey = getMapViewKey(extractAlbumIdFromPath(pathname), defaultAlbumId);
  const [restoredView] = useState(() => readMapView(viewKey));
  // debounce를 거치지 않은 최신 위치·줌 (이동 직후 바로 페이지를 떠나도 정확히 저장하기 위함)
  // 한 번도 정해지지 않았으면 null (앨범 중심을 받기 전의 기본 위치를 저장하지 않기 위함)
  const latestViewRef = useRef<LocationState | null>(restoredView);

  useEffect(() => {
    clearMapView(viewKey);
  }, [viewKey]);

  const trackView = useCallback((view: LocationState) => {
    latestViewRef.current = view;
  }, []);

  const saveViewForReturn = useCallback(() => {
    if (!latestViewRef.current) return;
    saveMapView(viewKey, latestViewRef.current);
  }, [viewKey]);

  return { restoredView, trackView, saveViewForReturn };
};
