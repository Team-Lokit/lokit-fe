import {
  getRegionLevelByZoom,
  getVisibleSidoCodes,
  mergeRegionCollections,
  toLabelPointCollection,
  toRegionLabelCollection,
} from '@/components/map/regionBaseLayer/regionBaseLayer.calc';
import type { RegionFeatureCollection } from '@/components/map/regionPhotoLayer/regionBoundary.calc';

const square = {
  type: 'Polygon' as const,
  coordinates: [
    [
      [127, 37],
      [127.1, 37],
      [127.1, 37.1],
      [127, 37],
    ] as [number, number][],
  ],
};

describe('줌 → 구역 단위', () => {
  it('8 미만은 시·도, 8 이상 12 미만은 시·군·구, 12 이상은 읍·면·동', () => {
    expect(getRegionLevelByZoom(7.9)).toBe('sido');
    expect(getRegionLevelByZoom(8)).toBe('sgg');
    expect(getRegionLevelByZoom(11.9)).toBe('sgg');
    expect(getRegionLevelByZoom(12)).toBe('emd');
    expect(getRegionLevelByZoom(16)).toBe('emd');
  });
});

describe('지명 포인트', () => {
  it('경계 데이터의 이름·라벨 위치로 포인트를 만들고, 이름이나 위치가 없는 구역은 뺀다', () => {
    const collection: RegionFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { code: '41', name: '경기', lx: 127.05, ly: 37.05 },
          geometry: square,
        },
        { type: 'Feature', properties: { code: '11' }, geometry: square },
      ],
    };

    expect(toRegionLabelCollection(collection).features).toEqual([
      {
        type: 'Feature',
        properties: { code: '41', name: '경기' },
        geometry: { type: 'Point', coordinates: [127.05, 37.05] },
      },
    ]);
  });

  it('따로 정한 지명(시·도 단계 섬 이름 등)도 같은 모양의 포인트로 만든다', () => {
    expect(
      toLabelPointCollection([{ code: '47940', name: '울릉도', lx: 130.85, ly: 37.49 }])
        .features,
    ).toEqual([
      {
        type: 'Feature',
        properties: { code: '47940', name: '울릉도' },
        geometry: { type: 'Point', coordinates: [130.85, 37.49] },
      },
    ]);
  });
});

describe('읍·면·동 파일 합치기', () => {
  it('시·도별 파일의 구역을 하나로 합친다', () => {
    const a: RegionFeatureCollection = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: { code: '11110615' }, geometry: square }],
    };
    const b: RegionFeatureCollection = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: { code: '41360250' }, geometry: square }],
    };

    expect(
      mergeRegionCollections([a, b]).features.map((feature) => feature.properties.code),
    ).toEqual(['11110615', '41360250']);
    expect(mergeRegionCollections([]).features).toEqual([]);
  });
});

describe('화면에 걸친 시·도', () => {
  it('화면 범위와 bbox 가 겹치는 시·도만 코드 순으로 반환한다', () => {
    const sidoBBoxes: [string, [number, number, number, number]][] = [
      ['41', [126.3, 36.9, 127.9, 38.3]],
      ['11', [126.7, 37.4, 127.2, 37.7]],
      ['50', [126.1, 33.1, 127.0, 33.6]],
    ];

    expect(getVisibleSidoCodes(sidoBBoxes, [127.0, 37.5, 127.1, 37.6])).toEqual([
      '11',
      '41',
    ]);
  });
});
