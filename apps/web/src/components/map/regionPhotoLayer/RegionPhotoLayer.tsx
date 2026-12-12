'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMap } from 'react-map-gl/mapbox';
import {
  computeWorldToScreen,
  lngLatToWorld,
  toRegionTransform,
  type ProjectedRegion,
} from './regionBoundary.calc';
import * as S from './RegionPhotoLayer.styles';

export interface RegionPhoto {
  /** 고유 키 (clusterId) */
  key: string;
  region: ProjectedRegion;
  imageUrl: string;
  /** 영역 위에 표시할 지역명 */
  label?: string;
  /** 지역명 위치 [경도, 위도] */
  labelLngLat: [number, number];
}

interface RegionPhotoLayerProps {
  regions: RegionPhoto[];
}

/**
 * 행정구역 경계 모양으로 사진을 잘라 지도 위에 표시하는 레이어
 *
 * - 지도 캔버스 컨테이너 안에 SVG 를 올리고, 구역마다 clipPath 로 경계 모양을 만든다.
 * - 지도가 움직일 때마다 React 렌더 없이 구역별 transform 만 갱신해서 경계를 따라가게 한다.
 * - 지역명은 확대·축소에 따라 글자 크기가 바뀌지 않도록 SVG 밖 HTML 로 그리고 위치만 갱신한다.
 * - 클릭 판정은 MapView 에서 경위도 기준으로 처리한다.
 */
const RegionPhotoLayer = ({ regions }: RegionPhotoLayerProps) => {
  const { current: mapRef } = useMap();
  const idPrefix = useId().replace(/:/g, '');
  const groupRefs = useRef(new Map<string, SVGGElement>());
  const labelRefs = useRef(new Map<string, HTMLSpanElement>());
  const regionsRef = useRef(regions);
  // 레이어가 처음 그려질 때 이미 있던 영역(사진 상세에서 돌아왔을 때처럼 캐시에서 바로 그려지는 경우)은
  // 새로 받아온 것처럼 보이지 않도록 페이드인 없이 바로 표시한다
  const [initialKeys] = useState(() => new Set(regions.map(({ key }) => key)));

  const updateTransforms = useCallback(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    const center = map.getCenter();
    const worldToScreen = computeWorldToScreen(
      ([lng, lat]) => map.project([lng, lat]),
      lngLatToWorld(center.lng, center.lat),
    );

    regionsRef.current.forEach(({ key, region, labelLngLat }) => {
      groupRefs.current
        .get(key)
        ?.setAttribute('transform', toRegionTransform(worldToScreen, region.origin));

      const label = labelRefs.current.get(key);
      if (label) {
        const { x, y } = map.project(labelLngLat);
        label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }
    });
  }, [mapRef]);

  // 구역 목록이 바뀌면 페인트 전에 위치를 맞춘다
  useLayoutEffect(() => {
    regionsRef.current = regions;
    updateTransforms();
  }, [regions, updateTransforms]);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    map.on('move', updateTransforms);
    map.on('resize', updateTransforms);
    return () => {
      map.off('move', updateTransforms);
      map.off('resize', updateTransforms);
    };
  }, [mapRef, updateTransforms]);

  const container = mapRef?.getMap().getCanvasContainer();
  if (!container || regions.length === 0) return null;

  return createPortal(
    <>
      <S.Svg aria-hidden>
        {regions.map(({ key, region, imageUrl }, index) => {
          const clipId = `${idPrefix}-region-${index}`;
          const { x, y, width, height } = region.imageRect;
          return (
            <g
              key={key}
              ref={(element) => {
                if (element) groupRefs.current.set(key, element);
                else groupRefs.current.delete(key);
              }}
            >
              <defs>
                <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                  <path d={region.path} clipRule="evenodd" />
                </clipPath>
              </defs>
              <S.RegionGroup
                clipPath={`url(#${clipId})`}
                $skipFadeIn={initialKeys.has(key)}
              >
                <S.Placeholder d={region.path} fillRule="evenodd" />
                <image
                  href={imageUrl}
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  preserveAspectRatio="xMidYMid slice"
                />
              </S.RegionGroup>
            </g>
          );
        })}
      </S.Svg>
      {/* 라벨끼리 겹쳐도 사진 위에 오도록 모든 영역 다음에 그린다 */}
      {regions.map(({ key, label }) =>
        label ? (
          <S.Label
            key={key}
            $skipFadeIn={initialKeys.has(key)}
            ref={(element) => {
              if (element) labelRefs.current.set(key, element);
              else labelRefs.current.delete(key);
            }}
          >
            {label}
          </S.Label>
        ) : null,
      )}
    </>,
    container,
  );
};

export default RegionPhotoLayer;
