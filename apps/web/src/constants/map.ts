import { colors } from '@/theme/colors';

/**
 * 지도 클러스터링 설정 상수
 */
export const MAP_CLUSTERING_CONFIG = {
  /** 클라이언트 클러스터링 시작 줌 레벨 (이 레벨 이상에서 클라이언트 클러스터링 사용) */
  CLIENT_CLUSTERING_MIN_ZOOM: 15,
  /** 클라이언트 클러스터 판별용 prefix */
  CLIENT_CLUSTER_PREFIX: 'client_',
  /** Supercluster 최대 줌 레벨 */
  SUPERCLUSTER_MAX_ZOOM: 20,
  /** Supercluster 클러스터 반지름 (픽셀) */
  SUPERCLUSTER_RADIUS: 28,
  /** Supercluster 최소 포인트 수 */
  SUPERCLUSTER_MIN_POINTS: 2,
} as const;

/**
 * 바운딩박스 기반 줌 레벨 계산 상수
 * 백엔드는 화면에 보이는 범위를 기준으로 확대된 범위를 제공합니다.
 * 이 상수들은 실제 필요한 줌 레벨을 계산할 때 이를 보정하기 위해 사용됩니다.
 */
export const BBOX_ZOOM_CALCULATION = {
  /** 백엔드 경도(가로) 확대 비율 */
  BACKEND_LNG_EXPANSION_RATIO: 3.3,
  /** 백엔드 위도(세로) 확대 비율 */
  BACKEND_LAT_EXPANSION_RATIO: 3,
  /** Mapbox 줌 레벨 계산 시 적용 팩터 */
  ZOOM_LEVEL_ADJUSTMENT_FACTOR: 2.5,
  /** 범위를 계산할 수 없을 때 기본 줌 레벨 */
  DEFAULT_ZOOM: 15,
} as const;

/**
 * 행정구역 영역 설정
 * 백엔드 /map/me v2 응답의 clusterId prefix 와 경계 파일 경로를 매핑한다.
 * - 줌 < 8: 시·도 / 8 ≤ 줌 < 12: 시·군·구 / 12 ≤ 줌: 읍·면·동 (백엔드는 줌 ≥ 15 에서 개별 사진을 주므로 요청 줌을 제한)
 */
export const MAP_REGION_CONFIG = {
  /** /map/me 행정구역 클러스터 응답 버전 헤더 */
  API_VERSION: '2.0',
  /** clusterId prefix → 구역 단위 */
  CLUSTER_PREFIX: {
    sd_: 'sido',
    sgg_: 'sgg',
    emd_: 'emd',
  },
  /** 경계 GeoJSON 경로 (public/geo, scripts/build-region-boundaries.mjs 로 생성) */
  BOUNDARY_PATH: {
    sido: '/geo/sido.json',
    sgg: '/geo/sgg.json',
    emd: (sidoCode: string) => `/geo/emd/${sidoCode}.json`,
  },
  /** 구역 단위가 바뀌는 줌 (백엔드 기준과 동일) */
  LEVEL_MIN_ZOOM: {
    sgg: 8,
    emd: 12,
  },
  /**
   * /map/me 에 요청하는 최대 줌
   * 백엔드는 줌 15 이상이면 개별 사진을 내려주지만, 더 확대해도 갑자기 핀으로 바뀌지 않고
   * 읍·면·동 영역을 유지하도록 요청 줌을 읍·면·동 단계 안으로 제한한다.
   */
  MAX_REQUEST_ZOOM: 14,
} as const;

/**
 * 바탕 지도 (무채색 행정구역 지도) 스타일
 * Mapbox 기본 레이어는 배경·물만 남기고, 행정구역 경계·지명은 public/geo 경계 데이터로 그린다.
 */
export const MAP_BASE_STYLE = {
  /** 바다·강 */
  WATER_COLOR: '#000000',
  /** 우리 경계 데이터 밖의 땅 (북한, 주변국) */
  CONTEXT_LAND_COLOR: '#202126',
  /** 행정구역 (현재 줌 단계 구역) */
  REGION_FILL_COLOR: '#2C2D33',
  /** 행정구역 경계선 */
  REGION_LINE_COLOR: '#18191D',
  REGION_LINE_WIDTH: 1,
  /** 행정구역 이름 (caption-11-bold, Grayscale/600) */
  LABEL_COLOR: colors.grayScale[600],
  LABEL_SIZE: 11,
  /**
   * 시·도 단계에서 따로 표시할 섬 지명 (섬 아래에 표시)
   * 시·도 지명은 내륙에만 찍혀 멀리 떨어진 섬이 이름 없는 얼룩처럼 보이므로 섬 이름을 함께 표시한다.
   * 위치(lx, ly)는 경계 데이터(sgg.json)의 울릉군 라벨 위치
   */
  SIDO_ISLAND_LABELS: [{ code: '47940', name: '울릉도', lx: 130.85648, ly: 37.49836 }],
} as const;
