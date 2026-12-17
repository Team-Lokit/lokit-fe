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

/**
 * 앱 재접속 시 지도 위치·줌을 복원해 주는 기간 (마지막으로 저장한 시점부터)
 * 지나면 기본 시작 화면으로 시작한다. (상대방이 그사이 올린 사진을 놓치지 않도록)
 */
export const PERSISTED_MAP_VIEW_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const getPersistedStorageKey = (key: string): string =>
  `${PERSISTED_MAP_VIEW_KEY_PREFIX}${key}`;

/** 저장 시각이 있고 만료 기간이 지나지 않았는지 */
const isPersistedMapViewFresh = (stored: string): boolean => {
  const { savedAt } = JSON.parse(stored) as { savedAt?: unknown };
  return typeof savedAt === 'number' && Date.now() - savedAt < PERSISTED_MAP_VIEW_TTL_MS;
};

/**
 * 앱 재접속(세션 종료 후 다시 진입) 시 복원할 지도 위치·줌을 localStorage에 저장
 * 저장할 때마다 만료 기간을 새로 센다.
 * @param key - getMapViewKey 로 만든 키 (앨범별로 따로 기억)
 */
export const savePersistedMapView = (key: string, view: LocationState): void => {
  try {
    localStorage.setItem(
      getPersistedStorageKey(key),
      JSON.stringify({ ...view, savedAt: Date.now() }),
    );
  } catch {
    // ignore
  }
};

/**
 * 앱 재접속 시 복원할 지도 위치·줌을 읽음
 * 없거나 유효하지 않으면, 만료됐으면(이때 저장값도 지움), 또는 서버 렌더 중이면 null
 */
export const readPersistedMapView = (key: string): LocationState | null => {
  try {
    const storageKey = getPersistedStorageKey(key);
    const stored = localStorage.getItem(storageKey);
    if (stored && !isPersistedMapViewFresh(stored)) {
      localStorage.removeItem(storageKey);
      return null;
    }
    return parseMapView(stored);
  } catch {
    return null;
  }
};

/** 앱 재접속 시 복원할 지도 위치·줌을 지움 */
const clearPersistedMapView = (key: string): void => {
  try {
    localStorage.removeItem(getPersistedStorageKey(key));
  } catch {
    // ignore
  }
};

/** storage에서 prefix로 시작하는 키를 모두 지움 */
const removeKeysWithPrefix = (storage: Storage, prefix: string): void => {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
    (key): key is string => key?.startsWith(prefix) ?? false,
  );
  keys.forEach((key) => storage.removeItem(key));
};

/**
 * 모든 앨범의 저장된 지도 위치·줌을 지움 (로그아웃·탈퇴 시)
 * 같은 기기에서 다른 계정으로 로그인했을 때 이전 사용자가 보던 위치에서 시작하지 않도록
 */
export const clearAllMapViews = (): void => {
  try {
    removeKeysWithPrefix(sessionStorage, MAP_VIEW_KEY_PREFIX);
    removeKeysWithPrefix(localStorage, PERSISTED_MAP_VIEW_KEY_PREFIX);
  } catch {
    // ignore
  }
};

/**
 * 사진을 올리거나 지우거나 수정했을 때 관련 앨범과 전체사진의 저장된 지도 위치·줌을 지움
 * 돌아왔을 때 예전 위치로 시작해 바뀐 사진이 화면 밖에 있지 않도록
 * @param albumIds - 사진이 속한(수정 시 옮기기 전·후) 앨범들 (모르는 앨범은 null·undefined로 넘기면 건너뜀)
 */
export const clearMapViewsForPhotoChange = (
  ...albumIds: (number | null | undefined)[]
): void => {
  const albumKeys = albumIds
    .filter((id): id is number => id !== null && id !== undefined)
    .map(String);
  [DEFAULT_MAP_VIEW_KEY, ...albumKeys].forEach((key) => {
    clearMapView(key);
    clearPersistedMapView(key);
  });
};
