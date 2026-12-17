'use client';

import { useDefaultAlbumId } from '@/hooks/useDefaultAlbumId';
import { LocationState } from '@/types/map.type';
import {
  clearMapView,
  getMapViewKey,
  readMapView,
  readPersistedMapView,
  saveMapView,
  savePersistedMapView,
} from '@/utils/mapViewStorage';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { extractAlbumIdFromPath } from '../_utils/mapRoute.calc';

/** 지도 조작이 끝난 뒤 재접속용으로 저장하기까지 기다리는 시간 (조작 중 매 프레임 저장하지 않기 위함) */
const PERSIST_DELAY_MS = 500;

interface UseRestoredMapViewReturn {
  /** 떠나기 직전(또는 앱 재접속 시 마지막으로)에 보던 위치·줌 (없으면 null) */
  restoredView: LocationState | null;
  /** 지도 위치·줌이 바뀔 때마다 호출해 최신 값을 기억 */
  trackView: (view: LocationState) => void;
  /** 돌아왔을 때 복원할 수 있도록 현재 위치·줌을 저장 (다른 페이지로 이동하기 직전에 호출) */
  saveViewForReturn: () => void;
}

/**
 * 지도 화면을 떠났다가 돌아왔을 때 보던 위치·줌을 복원하기 위한 커스텀 훅
 * - 앨범별로 기억 (홈과 기본 앨범은 같은 전체사진으로 취급)
 * - 사진 상세 등에서 돌아온 경우: 떠나기 직전 위치·줌을 한 번만 복원 (sessionStorage)
 * - 앱을 다시 켠 경우: 마지막으로 보던 위치·줌으로 시작 (localStorage)
 *   지도 조작이 끝나고 잠시 뒤 저장 (앱 전환기에서 바로 종료하면 백그라운드 이벤트 없이 꺼지므로)
 *   앱이 백그라운드로 내려가거나 페이지가 내려갈 때, 다른 페이지로 이동하기 직전에도 저장
 */
export const useRestoredMapView = (): UseRestoredMapViewReturn => {
  const pathname = usePathname();
  const defaultAlbumId = useDefaultAlbumId();
  const viewKey = getMapViewKey(extractAlbumIdFromPath(pathname), defaultAlbumId);
  const [restoredView] = useState(
    () => readMapView(viewKey) ?? readPersistedMapView(viewKey),
  );
  // debounce를 거치지 않은 최신 위치·줌 (이동 직후 바로 페이지를 떠나도 정확히 저장하기 위함)
  // 한 번도 정해지지 않았으면 null (앨범 중심을 받기 전의 기본 위치를 저장하지 않기 위함)
  const latestViewRef = useRef<LocationState | null>(restoredView);

  useEffect(() => {
    clearMapView(viewKey);
  }, [viewKey]);

  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistView = useCallback(() => {
    if (persistTimerRef.current) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (!latestViewRef.current) return;
    savePersistedMapView(viewKey, latestViewRef.current);
  }, [viewKey]);

  const trackView = useCallback(
    (view: LocationState) => {
      latestViewRef.current = view;
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
      persistTimerRef.current = setTimeout(persistView, PERSIST_DELAY_MS);
    },
    [persistView],
  );

  useEffect(() => {
    return () => {
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    };
  }, []);

  // 앱이 백그라운드로 내려가거나(앱 종료 직전 포함) 페이지가 내려갈 때 재접속용으로 저장
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') persistView();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', persistView);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', persistView);
    };
  }, [persistView]);

  const saveViewForReturn = useCallback(() => {
    if (!latestViewRef.current) return;
    saveMapView(viewKey, latestViewRef.current);
    persistView();
  }, [viewKey, persistView]);

  return { restoredView, trackView, saveViewForReturn };
};
