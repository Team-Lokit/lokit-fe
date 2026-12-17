import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllMapViews,
  clearMapView,
  clearMapViewsForPhotoChange,
  DEFAULT_MAP_VIEW_KEY,
  getMapViewKey,
  PERSISTED_MAP_VIEW_TTL_MS,
  readMapView,
  readPersistedMapView,
  saveMapView,
  savePersistedMapView,
} from '@/utils/mapViewStorage';

const VIEW = { latitude: 37.5665, longitude: 126.978, zoom: 13.2 };

describe('mapViewStorage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('저장한 위치·줌을 그대로 읽는다', () => {
    saveMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('앨범별로 따로 기억한다', () => {
    saveMapView(getMapViewKey(5, 1), VIEW);
    expect(readMapView(getMapViewKey(6, 1))).toBeNull();
    expect(readMapView(getMapViewKey(5, 1))).toEqual(VIEW);
  });

  it('홈과 기본 앨범 페이지는 같은 키를 쓴다', () => {
    expect(getMapViewKey(null, 1)).toBe(DEFAULT_MAP_VIEW_KEY);
    expect(getMapViewKey(null, undefined)).toBe(DEFAULT_MAP_VIEW_KEY);
    expect(getMapViewKey(1, 1)).toBe(DEFAULT_MAP_VIEW_KEY);
    expect(getMapViewKey(5, 1)).toBe('5');
  });

  it('지우면 null', () => {
    saveMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    clearMapView(DEFAULT_MAP_VIEW_KEY);
    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });

  it('유효하지 않은 값은 null', () => {
    sessionStorage.setItem(
      'lokit:mapView:default',
      '{"latitude":"a","longitude":1,"zoom":2}',
    );
    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
    sessionStorage.setItem('lokit:mapView:default', 'not-json');
    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });
});

describe('mapViewStorage - 앱 재접속용 저장', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('저장한 위치·줌을 그대로 읽는다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('세션이 끝나도(앱 재시작) 남아 있다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    sessionStorage.clear();
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('여러 번 읽어도 지워지지 않는다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    readPersistedMapView(DEFAULT_MAP_VIEW_KEY);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('앨범별로 따로 기억한다', () => {
    savePersistedMapView(getMapViewKey(5, 1), VIEW);
    expect(readPersistedMapView(getMapViewKey(6, 1))).toBeNull();
    expect(readPersistedMapView(getMapViewKey(5, 1))).toEqual(VIEW);
  });

  it('한 번만 복원하는 세션 저장값과 섞이지 않는다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    clearMapView(DEFAULT_MAP_VIEW_KEY);
    expect(readMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('유효하지 않은 값은 null', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    for (const key of Object.keys(localStorage)) {
      localStorage.setItem(key, '{"latitude":1,"longitude":1,"zoom":null}');
    }
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });
});

describe('mapViewStorage - 앱 재접속용 저장 만료', () => {
  const NOW = new Date('2026-12-17T09:00:00+09:00').getTime();

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('만료 기간 안에는 그대로 읽는다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    vi.setSystemTime(NOW + PERSISTED_MAP_VIEW_TTL_MS - 1);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('만료 기간이 지나면 null이고 저장값도 지운다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    vi.setSystemTime(NOW + PERSISTED_MAP_VIEW_TTL_MS);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
    expect(localStorage.getItem('lokit:lastMapView:default')).toBeNull();
  });

  it('다시 저장하면 그때부터 기간을 새로 센다', () => {
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    vi.setSystemTime(NOW + PERSISTED_MAP_VIEW_TTL_MS - 1);
    savePersistedMapView(DEFAULT_MAP_VIEW_KEY, VIEW);
    vi.setSystemTime(NOW + PERSISTED_MAP_VIEW_TTL_MS + 1);
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toEqual(VIEW);
  });

  it('저장 시각이 없는 예전 값은 만료로 본다', () => {
    localStorage.setItem('lokit:lastMapView:default', JSON.stringify(VIEW));
    expect(readPersistedMapView(DEFAULT_MAP_VIEW_KEY)).toBeNull();
  });
});

describe('mapViewStorage - 저장값 지우기', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  const saveBoth = (key: string) => {
    saveMapView(key, VIEW);
    savePersistedMapView(key, VIEW);
  };

  const expectCleared = (key: string) => {
    expect(readMapView(key)).toBeNull();
    expect(readPersistedMapView(key)).toBeNull();
  };

  const expectKept = (key: string) => {
    expect(readMapView(key)).toEqual(VIEW);
    expect(readPersistedMapView(key)).toEqual(VIEW);
  };

  it('로그아웃용: 모든 앨범의 저장값을 지우고 다른 값은 남긴다', () => {
    saveBoth(DEFAULT_MAP_VIEW_KEY);
    saveBoth('5');
    localStorage.setItem('other', 'keep');
    sessionStorage.setItem('other', 'keep');

    clearAllMapViews();

    expectCleared(DEFAULT_MAP_VIEW_KEY);
    expectCleared('5');
    expect(localStorage.getItem('other')).toBe('keep');
    expect(sessionStorage.getItem('other')).toBe('keep');
  });

  it('사진 변경용: 해당 앨범과 전체사진의 저장값만 지운다', () => {
    saveBoth(DEFAULT_MAP_VIEW_KEY);
    saveBoth('5');
    saveBoth('6');

    clearMapViewsForPhotoChange(5);

    expectCleared(DEFAULT_MAP_VIEW_KEY);
    expectCleared('5');
    expectKept('6');
  });

  it('사진 변경용: 여러 앨범(수정 전·후 앨범)과 전체사진의 저장값을 지운다', () => {
    saveBoth(DEFAULT_MAP_VIEW_KEY);
    saveBoth('5');
    saveBoth('6');
    saveBoth('7');

    clearMapViewsForPhotoChange(5, 6, null, undefined);

    expectCleared(DEFAULT_MAP_VIEW_KEY);
    expectCleared('5');
    expectCleared('6');
    expectKept('7');
  });

  it('사진 변경용: 앨범을 모르면 전체사진의 저장값만 지운다', () => {
    saveBoth(DEFAULT_MAP_VIEW_KEY);
    saveBoth('5');

    clearMapViewsForPhotoChange(undefined);

    expectCleared(DEFAULT_MAP_VIEW_KEY);
    expectKept('5');
  });
});
