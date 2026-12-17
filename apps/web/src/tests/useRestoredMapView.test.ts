import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRestoredMapView } from '@/app/_hooks/useRestoredMapView';
import {
  DEFAULT_MAP_VIEW_KEY,
  readMapView,
  readPersistedMapView,
  saveMapView,
  savePersistedMapView,
} from '@/utils/mapViewStorage';

const mockPathname = vi.hoisted(() => ({ current: '/' }));

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname.current,
}));

vi.mock('@/hooks/useDefaultAlbumId', () => ({
  useDefaultAlbumId: () => 1,
}));

const PERSISTED_VIEW = { latitude: 33.4996, longitude: 126.5312, zoom: 11 };
const SESSION_VIEW = { latitude: 37.5665, longitude: 126.978, zoom: 13.2 };
const MOVED_VIEW = { latitude: 35.1796, longitude: 129.0756, zoom: 12.4 };
/** 지도 조작이 끝난 뒤 재접속용으로 저장하기까지 기다리는 시간 */
const PERSIST_DELAY_MS = 500;

const setVisibilityState = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
};

/** 앱이 백그라운드로 내려가는 상황 (앱 종료 직전에도 발생) */
const goToBackground = () => {
  setVisibilityState('hidden');
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('useRestoredMapView - 앱 재접속 시 지도 위치·줌 복원', () => {
  beforeEach(() => {
    mockPathname.current = '/';
    sessionStorage.clear();
    localStorage.clear();
    setVisibilityState('visible');
  });

  afterEach(() => {
    setVisibilityState('visible');
  });

  it('세션 저장값이 없으면(앱 재시작) 마지막으로 보던 위치·줌으로 시작한다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, PERSISTED_VIEW);

    const { result } = renderHook(() => useRestoredMapView());

    expect(result.current.restoredView).toEqual(PERSISTED_VIEW);
  });

  it('사진 상세 등에서 돌아온 경우엔 세션 저장값이 우선한다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, PERSISTED_VIEW);
    saveMapView(DEFAULT_MAP_VIEW_KEY, SESSION_VIEW);

    const { result } = renderHook(() => useRestoredMapView());

    expect(result.current.restoredView).toEqual(SESSION_VIEW);
  });

  it('앨범별로 마지막 위치·줌을 복원한다', () => {
    savePersistedMapView('5', PERSISTED_VIEW);
    mockPathname.current = '/album/6';

    const { result: otherAlbum } = renderHook(() => useRestoredMapView());
    expect(otherAlbum.current.restoredView).toBeNull();

    mockPathname.current = '/album/5';
    const { result: sameAlbum } = renderHook(() => useRestoredMapView());
    expect(sameAlbum.current.restoredView).toEqual(PERSISTED_VIEW);
  });

  it('앱이 백그라운드로 내려가면 최신 위치·줌을 남겨 둔다', () => {
    const { result } = renderHook(() => useRestoredMapView());

    act(() => {
      result.current.trackView(MOVED_VIEW);
    });
    act(() => {
      goToBackground();
    });

    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
  });

  it('페이지가 내려갈 때(pagehide)도 최신 위치·줌을 남겨 둔다', () => {
    const { result } = renderHook(() => useRestoredMapView());

    act(() => {
      result.current.trackView(MOVED_VIEW);
    });
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });

    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
  });

  it('다른 페이지로 이동하기 직전에도 앱 재접속용으로 남겨 둔다', () => {
    const { result } = renderHook(() => useRestoredMapView());

    act(() => {
      result.current.trackView(MOVED_VIEW);
      result.current.saveViewForReturn();
    });

    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
  });

  describe('앱 생명주기 이벤트 없이 종료되는 경우 (앱 전환기에서 바로 종료)', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('지도 조작이 끝나고 잠시 뒤 최신 위치·줌을 남겨 둔다', () => {
      const { result } = renderHook(() => useRestoredMapView());

      act(() => {
        result.current.trackView(MOVED_VIEW);
      });
      act(() => {
        vi.advanceTimersByTime(PERSIST_DELAY_MS);
      });

      expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
    });

    it('조작하는 동안에는 남기지 않고, 끝난 뒤 마지막 위치·줌만 남긴다', () => {
      const { result } = renderHook(() => useRestoredMapView());

      act(() => {
        result.current.trackView(SESSION_VIEW);
      });
      act(() => {
        vi.advanceTimersByTime(PERSIST_DELAY_MS - 100);
      });
      expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();

      act(() => {
        result.current.trackView(MOVED_VIEW);
      });
      act(() => {
        vi.advanceTimersByTime(PERSIST_DELAY_MS);
      });

      expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(MOVED_VIEW);
    });

    it('언마운트 후에는 남기지 않는다', () => {
      const { result, unmount } = renderHook(() => useRestoredMapView());

      act(() => {
        result.current.trackView(MOVED_VIEW);
      });
      unmount();
      act(() => {
        vi.advanceTimersByTime(PERSIST_DELAY_MS);
      });

      expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
    });
  });

  it('위치가 한 번도 정해지지 않았으면 기본 위치를 남기지 않는다', () => {
    renderHook(() => useRestoredMapView());

    act(() => {
      goToBackground();
    });

    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });

  it('언마운트 후에는 백그라운드 전환에 반응하지 않는다', () => {
    const { result, unmount } = renderHook(() => useRestoredMapView());

    act(() => {
      result.current.trackView(MOVED_VIEW);
    });
    unmount();
    act(() => {
      goToBackground();
    });

    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });
});
