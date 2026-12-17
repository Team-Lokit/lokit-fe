import {
  findPinAtLngLat,
  getRegionEntries,
  getRegionLabel,
} from '@/components/map/regionPhotoLayer/regionPhoto.calc';
import {
  projectRegionFeature,
  type ProjectedRegion,
} from '@/components/map/regionPhotoLayer/regionBoundary.calc';
import type { MapPin } from '@/types/map.type';

const square = (code: string, lng: number, lat: number): ProjectedRegion =>
  projectRegionFeature({
    type: 'Feature',
    properties: { code },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [lng, lat],
          [lng + 0.1, lat],
          [lng + 0.1, lat + 0.1],
          [lng, lat + 0.1],
          [lng, lat],
        ],
      ],
    },
  })!;

const pin = (overrides: Partial<MapPin>): MapPin => ({
  id: 0,
  albumId: 0,
  latitude: 37,
  longitude: 127,
  imageUrl: '',
  imageCount: 1,
  isCluster: true,
  ...overrides,
});

const seoul = pin({ clusterId: 'sd_11', regionLevel: 'sido', regionCode: '11' });
const unknown = pin({ clusterId: 'sd_99', regionLevel: 'sido', regionCode: '99' });
const loadingEmd = pin({
  clusterId: 'emd_41111510',
  regionLevel: 'emd',
  regionCode: '41111510',
});
const photo = pin({ id: 7, isCluster: false });

const regionsByPath = new Map([
  ['/geo/sido.json', new Map([['11', square('11', 127, 37)]])],
]);

describe('영역으로 표시할 지도 항목 고르기', () => {
  it('경계 데이터가 있는 행정구역 클러스터만 영역으로 표시하고, 나머지는 핀으로도 표시하지 않는다', () => {
    const regionEntries = getRegionEntries(
      [seoul, unknown, loadingEmd, photo],
      regionsByPath,
    );

    expect(regionEntries.map((entry) => entry.pin)).toEqual([seoul]);
  });
});

describe('영역 지역명', () => {
  const named = projectRegionFeature({
    type: 'Feature',
    properties: { code: '41', name: '경기', lx: 127.05, ly: 37.05 },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [127, 37],
          [127.1, 37],
          [127.1, 37.1],
          [127, 37.1],
          [127, 37],
        ],
      ],
    },
  })!;
  const gyeonggi = pin({
    clusterId: 'sd_41',
    regionLevel: 'sido',
    regionCode: '41',
    regionName: '경기도',
    longitude: 127.02,
    latitude: 37.02,
  });

  it('바탕 지도 지명과 같도록 경계 데이터의 이름·라벨 위치를 쓴다', () => {
    expect(getRegionLabel({ pin: gyeonggi, region: named })).toEqual({
      label: '경기',
      labelLngLat: [127.05, 37.05],
    });
  });

  it('경계 데이터에 이름·라벨 위치가 없으면 서버 이름과 대표점을 쓴다', () => {
    expect(getRegionLabel({ pin: gyeonggi, region: square('41', 127, 37) })).toEqual({
      label: '경기도',
      labelLngLat: [127.02, 37.02],
    });
  });
});

describe('영역 클릭', () => {
  const regionEntries = getRegionEntries([seoul], regionsByPath);

  it('영역 안을 누르면 그 영역의 항목을 찾고, 영역 밖을 누르면 아무 항목도 찾지 않는다', () => {
    expect(findPinAtLngLat(regionEntries, 127.05, 37.05)).toBe(seoul);
    expect(findPinAtLngLat(regionEntries, 127.5, 37.5)).toBeUndefined();
  });
});
