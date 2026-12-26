/// <reference path="./exifreader-src.d.ts" />
// dist(UMD) 대신 src(ESM)를 import한다.
// dist는 URL/파일 로더가 https/http/fs를 하드 require해 React Native(Metro) 번들에서 해석 실패한다.
// src는 해당 로더를 webpack 매직(__non_webpack_require__)으로 숨겨 정적 해석 대상에서 제외되며,
// 우리는 ArrayBuffer만 넘기므로 그 코드 경로는 실행되지 않는다. (exifreader 공식 RN 안내)
import { load } from 'exifreader/src/exif-reader.js';
// 타입만 패키지 루트에서 가져온다 (런타임 import 아님)
import type { ExpandedTags } from 'exifreader';

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
}

export interface PhotoExif {
  /** 촬영 위치. 없으면 null */
  location: GpsCoordinates | null;
  /**
   * 촬영 일시 (ISO 8601). 없으면 null
   * - 시간대가 기록돼 있으면 오프셋 포함: "2026-07-04T23:22:50+09:00"
   * - 없으면 오프셋 없는 로컬 시각: "2026-07-04T23:22:50"
   */
  takenAt: string | null;
}

type ExifTags = NonNullable<ExpandedTags['exif']>;

/**
 * 실제 촬영 위치로 쓸 수 있는 좌표인지 확인한다.
 * - NaN/Infinity/null 거부: Android 사진 피커는 GPS를 0/0 분수로 지운 사본을 넘겨서
 *   exifreader 계산 결과가 NaN이 되고, 브리지 JSON을 거치면 null이 된다.
 * - (0, 0) 거부: GPS를 0으로 지운 사본. 실제 그 위치(기니만 바다)에서 찍을 일은 없다.
 */
export const isValidGpsCoordinates = (value: unknown): value is GpsCoordinates => {
  if (!value || typeof value !== 'object') return false;
  const { latitude, longitude } = value as Record<string, unknown>;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return false;
  return !(latitude === 0 && longitude === 0);
};

const readGps = (tags: ExpandedTags): GpsCoordinates | null => {
  const coordinates = { latitude: tags.gps?.Latitude, longitude: tags.gps?.Longitude };
  return isValidGpsCoordinates(coordinates) ? coordinates : null;
};

/** EXIF 날짜 "YYYY:MM:DD HH:MM:SS" */
const EXIF_DATE_TIME = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
/** EXIF 시간대 "+09:00" */
const EXIF_OFFSET = /^[+-]\d{2}:\d{2}$/;

const toIsoDateTime = (dateTime?: string, offset?: string): string | null => {
  const match = dateTime?.trim().match(EXIF_DATE_TIME);
  if (!match) return null;

  const [, year, month, day, hour, minute, second] = match;
  // 시계가 설정되지 않은 카메라는 "0000:00:00 00:00:00"을 기록한다
  if (Number(year) === 0 || Number(month) === 0 || Number(day) === 0) return null;

  const local = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  const trimmedOffset = offset?.trim();
  return trimmedOffset && EXIF_OFFSET.test(trimmedOffset) ? local + trimmedOffset : local;
};

const readTakenAt = (exif?: ExifTags): string | null =>
  toIsoDateTime(
    exif?.DateTimeOriginal?.description,
    exif?.OffsetTimeOriginal?.description,
  ) ?? toIsoDateTime(exif?.DateTime?.description, exif?.OffsetTime?.description);

/**
 * 이미지 EXIF에서 촬영 위치와 촬영 일시를 한 번에 파싱한다.
 * - exifreader로 JPEG/HEIC/HEIF/WebP/PNG/TIFF를 모두 처리한다.
 * - 원본 파일만 있으면 되므로 사진 라이브러리 권한이 필요 없다.
 *   (네이티브 피커의 includeExtra는 권한을 요구해서 쓰지 않는다)
 */
export const parsePhotoExif = (arrayBuffer: ArrayBuffer): PhotoExif => {
  try {
    const tags = load(arrayBuffer, { expanded: true });
    return { location: readGps(tags), takenAt: readTakenAt(tags.exif) };
  } catch {
    return { location: null, takenAt: null };
  }
};

/**
 * 이미지 EXIF 메타데이터에서 GPS 좌표를 파싱하는 함수
 * - exifreader로 JPEG/HEIC/HEIF/WebP/PNG/TIFF를 모두 처리한다.
 */
export const parseGpsFromExif = (arrayBuffer: ArrayBuffer): GpsCoordinates | null =>
  parsePhotoExif(arrayBuffer).location;
