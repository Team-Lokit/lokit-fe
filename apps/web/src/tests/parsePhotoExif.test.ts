import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('exifreader/src/exif-reader.js', () => ({ load: vi.fn() }));

import { load } from 'exifreader/src/exif-reader.js';
import { parsePhotoExif } from '@repo/webview-bridge';

const mockLoad = vi.mocked(load);
const buf = new ArrayBuffer(8);

const GYEONGJU = { latitude: 35.8562, longitude: 129.2247 };

const tag = (description: string) => ({ value: [description], description });

describe('parsePhotoExif (위치 + 촬영일을 한 번에 파싱)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('EXIF를 한 번만 읽어 위치와 촬영일을 함께 돌려준다', () => {
    mockLoad.mockReturnValue({
      gps: { Latitude: GYEONGJU.latitude, Longitude: GYEONGJU.longitude },
      exif: {
        DateTimeOriginal: tag('2026:07:04 23:22:50'),
        OffsetTimeOriginal: tag('+09:00'),
      },
    } as never);

    expect(parsePhotoExif(buf)).toEqual({
      location: GYEONGJU,
      takenAt: '2026-07-04T23:22:50+09:00',
    });
    expect(mockLoad).toHaveBeenCalledTimes(1);
  });

  it('시간대 정보가 없으면 오프셋 없는 로컬 시각으로 돌려준다', () => {
    mockLoad.mockReturnValue({
      exif: { DateTimeOriginal: tag('2026:01:01 12:00:00') },
    } as never);

    expect(parsePhotoExif(buf).takenAt).toBe('2026-01-01T12:00:00');
  });

  it('DateTimeOriginal이 없으면 DateTime(+OffsetTime)으로 폴백한다', () => {
    mockLoad.mockReturnValue({
      exif: { DateTime: tag('2025:12:24 20:00:00'), OffsetTime: tag('-05:00') },
    } as never);

    expect(parsePhotoExif(buf).takenAt).toBe('2025-12-24T20:00:00-05:00');
  });

  it('촬영일이 비어 있거나 형식이 깨졌으면 null', () => {
    mockLoad.mockReturnValue({
      exif: { DateTimeOriginal: tag('0000:00:00 00:00:00') },
    } as never);
    expect(parsePhotoExif(buf).takenAt).toBeNull();

    mockLoad.mockReturnValue({ exif: { DateTimeOriginal: tag('    ') } } as never);
    expect(parsePhotoExif(buf).takenAt).toBeNull();
  });

  it('EXIF가 아예 없으면 위치·촬영일 모두 null', () => {
    mockLoad.mockReturnValue({} as never);

    expect(parsePhotoExif(buf)).toEqual({ location: null, takenAt: null });
  });

  it('exifreader가 throw하면 위치·촬영일 모두 null로 degrade한다', () => {
    mockLoad.mockImplementation(() => {
      throw new Error('unsupported format');
    });

    expect(parsePhotoExif(buf)).toEqual({ location: null, takenAt: null });
  });

  it('GPS 값이 0/0으로 지워져 NaN이 되면 위치는 null (Android 사진 피커가 넘기는 사본)', () => {
    mockLoad.mockReturnValue({ gps: { Latitude: NaN, Longitude: NaN } } as never);

    expect(parsePhotoExif(buf).location).toBeNull();
  });

  it('위경도가 모두 0이면 지워진 GPS로 보고 위치는 null', () => {
    mockLoad.mockReturnValue({ gps: { Latitude: 0, Longitude: 0 } } as never);

    expect(parsePhotoExif(buf).location).toBeNull();
  });
});
