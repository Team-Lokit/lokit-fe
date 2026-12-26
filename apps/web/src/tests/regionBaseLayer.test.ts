import {
  findFocusedParentCode,
  getFocusedRegionCodes,
  getLayerFocusedCodes,
  getGridSamplePoints,
  getParentRegionCode,
  getRegionLevelByZoom,
  getVisibleSidoCodes,
  mergeRegionCollections,
  toLabelPointCollection,
  toRegionLabelCollection,
} from '@/components/map/regionBaseLayer/regionBaseLayer.calc';
import {
  projectRegionFeature,
  type ProjectedRegion,
  type RegionFeatureCollection,
} from '@/components/map/regionPhotoLayer/regionBoundary.calc';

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

describe('상위 구역 코드', () => {
  const sggCodes = new Set(['41110', '11215', '41360']);

  it('시·군·구의 상위 구역은 코드 앞 2자리 시·도', () => {
    expect(getParentRegionCode('sgg', '41360', sggCodes)).toBe('41');
  });

  it('읍·면·동의 상위 구역은 코드 앞 5자리 시·군·구', () => {
    expect(getParentRegionCode('emd', '41360250', sggCodes)).toBe('41360');
    // 끝자리가 0 이 아닌 시·군·구 (광진구)
    expect(getParentRegionCode('emd', '11215710', sggCodes)).toBe('11215');
  });

  it('구가 있는 시의 읍·면·동은 구 코드 대신 시 코드를 상위 구역으로 쓴다', () => {
    // 수원시 장안구(41111) 의 동 → 수원시(41110)
    expect(getParentRegionCode('emd', '41111530', sggCodes)).toBe('41110');
  });

  it('시·도는 상위 구역이 없다', () => {
    expect(getParentRegionCode('sido', '41', sggCodes)).toBeNull();
  });
});

describe('화면 격자 샘플 점', () => {
  it('화면을 가로·세로 칸으로 나눈 각 칸의 가운데 점', () => {
    expect(getGridSamplePoints(100, 40, 2, 2)).toEqual([
      [25, 10],
      [75, 10],
      [25, 30],
      [75, 30],
    ]);
  });
});

const box = (
  code: string,
  [west, south, east, north]: [number, number, number, number],
): ProjectedRegion =>
  projectRegionFeature({
    type: 'Feature',
    properties: { code },
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
          [west, south],
        ],
      ],
    },
  })!;

describe('포커싱된 상위 구역', () => {
  const regions = [
    box('41110', [127, 37, 127.5, 37.5]),
    box('41130', [127.5, 37, 128, 37.5]),
    box('11110', [126.5, 37, 127, 37.5]),
  ];
  const getParent = (code: string) => code.slice(0, 2);

  it('샘플 점이 가장 많이 떨어진 상위 구역 (화면에서 가장 넓게 보이는 상위 구역)', () => {
    const points: [number, number][] = [
      [126.7, 37.2], // 서울
      [126.8, 37.3], // 서울
      [127.2, 37.2], // 경기
      [127.7, 37.2], // 경기 (다른 시)
      [127.8, 37.3], // 경기 (다른 시)
    ];
    expect(findFocusedParentCode(points, regions, getParent)).toBe('41');
  });

  it('구역에 떨어진 점이 없으면 (바다만 보이면) null', () => {
    expect(findFocusedParentCode([[130, 30]], regions, getParent)).toBeNull();
  });
});

describe('포커싱된 구역 코드', () => {
  const collection: RegionFeatureCollection = {
    type: 'FeatureCollection',
    features: ['41110', '41130', '11110'].map((code) => ({
      type: 'Feature' as const,
      properties: { code },
      geometry: square,
    })),
  };

  it('상위 구역이 포커싱된 구역인 구역 코드만 반환한다', () => {
    expect(getFocusedRegionCodes(collection, '41', (code) => code.slice(0, 2))).toEqual([
      '41110',
      '41130',
    ]);
  });
});

describe('단계별 레이어의 포커싱 구역 코드', () => {
  it('시·도 단계는 계산한 단계와 관계없이 모든 구역이 포커싱(null)', () => {
    expect(getLayerFocusedCodes('sido', 'sgg', ['41110'])).toBeNull();
  });

  it('포커싱을 계산한 단계는 계산한 코드를 그대로 쓴다', () => {
    expect(getLayerFocusedCodes('sgg', 'sgg', ['41110'])).toEqual(['41110']);
    // 바다만 보여서 포커싱 구역이 없으면 모두 밝게
    expect(getLayerFocusedCodes('sgg', 'sgg', null)).toBeNull();
  });

  it('아직 포커싱을 계산하지 않은 단계는 모두 어둡게(빈 배열)', () => {
    expect(getLayerFocusedCodes('emd', 'sgg', ['41110'])).toEqual([]);
    expect(getLayerFocusedCodes('sgg', 'sido', null)).toEqual([]);
  });
});
