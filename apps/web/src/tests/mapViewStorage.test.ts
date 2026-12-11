import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearMapView,
  DEFAULT_MAP_VIEW_KEY,
  getMapViewKey,
  readMapView,
  saveMapView,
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
