import type { LocationState } from '@/types/map.type';

const MAP_VIEW_KEY_PREFIX = 'lokit:mapView:';

/** 전체사진(홈·기본 앨범)의 지도 위치를 기억하는 키 */
export const DEFAULT_MAP_VIEW_KEY = 'default';

/**
 * 지도 위치를 기억할 단위(앨범)별 키
 * 홈과 기본 앨범 페이지는 같은 전체사진이므로 같은 키를 쓴다.
 */
export const getMapViewKey = (
  albumIdFromPath: number | null,
  defaultAlbumId: number | undefined,
): string =>
  albumIdFromPath === null || albumIdFromPath === defaultAlbumId
    ? DEFAULT_MAP_VIEW_KEY
    : String(albumIdFromPath);

const getStorageKey = (key: string): string => `${MAP_VIEW_KEY_PREFIX}${key}`;

const isLocationState = (value: unknown): value is LocationState => {
  if (typeof value !== 'object' || value === null) return false;
  const { latitude, longitude, zoom } = value as Record<string, unknown>;
  return [latitude, longitude, zoom].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  );
};

/**
 * 지도 화면을 떠나기 직전의 위치·줌을 sessionStorage에 저장
 * @param key - getMapViewKey 로 만든 키 (앨범별로 따로 기억)
 */
export const saveMapView = (key: string, view: LocationState): void => {
  try {
    sessionStorage.setItem(getStorageKey(key), JSON.stringify(view));
  } catch {
    // ignore
  }
};

/** 저장된 문자열을 지도 위치·줌으로 해석 (없거나 유효하지 않으면 null) */
const parseMapView = (stored: string | null): LocationState | null => {
  if (!stored) return null;
  const parsed: unknown = JSON.parse(stored);
  if (!isLocationState(parsed)) return null;
  return {
    latitude: parsed.latitude,
    longitude: parsed.longitude,
    zoom: parsed.zoom,
  };
};

/** 저장해 둔 지도 위치·줌을 읽음 (없거나 유효하지 않으면, 또는 서버 렌더 중이면 null) */
export const readMapView = (key: string): LocationState | null => {
  try {
    return parseMapView(sessionStorage.getItem(getStorageKey(key)));
  } catch {
    return null;
  }
};

/** 저장해 둔 지도 위치·줌을 지움 */
export const clearMapView = (key: string): void => {
  try {
    sessionStorage.removeItem(getStorageKey(key));
  } catch {
    // ignore
  }
};

const PERSISTED_MAP_VIEW_KEY_PREFIX = 'lokit:lastMapView:';

const getPersistedStorageKey = (key: string): string =>
  `${PERSISTED_MAP_VIEW_KEY_PREFIX}${key}`;

/**
 * 앱 재접속(세션 종료 후 다시 진입) 시 복원할 지도 위치·줌을 localStorage에 저장
 * @param key - getMapViewKey 로 만든 키 (앨범별로 따로 기억)
 */
export const savePersistedMapView = (key: string, view: LocationState): void => {
  try {
    localStorage.setItem(getPersistedStorageKey(key), JSON.stringify(view));
  } catch {
    // ignore
  }
};

/** 앱 재접속 시 복원할 지도 위치·줌을 읽음 (없거나 유효하지 않으면, 또는 서버 렌더 중이면 null) */
export const readPersistedMapView = (key: string): LocationState | null => {
  try {
    return parseMapView(localStorage.getItem(getPersistedStorageKey(key)));
  } catch {
    return null;
  }
};
