export interface LocationState {
  latitude: number;
  longitude: number;
  zoom: number;
}

/** 행정구역 표시 단위 (시·도 / 시·군·구 / 읍·면·동) */
export type RegionLevel = 'sido' | 'sgg' | 'emd';

/** 지도에 영역(경계 모양)으로 표시하는 행정구역 클러스터 */
export interface MapRegion {
  /** 행정구역 클러스터 ID (예: sgg_41110) */
  clusterId: string;
  /** 대표점 */
  latitude: number;
  longitude: number;
  /** 대표 사진 썸네일 */
  imageUrl: string;
  /** 사진 수 */
  imageCount: number;
  /** 구역 단위 */
  regionLevel?: RegionLevel;
  /** 행정구역 코드 (clusterId 에서 prefix 를 뺀 값. 예: sgg_41110 → 41110) */
  regionCode?: string;
  /** 행정구역 이름 */
  regionName?: string;
}
