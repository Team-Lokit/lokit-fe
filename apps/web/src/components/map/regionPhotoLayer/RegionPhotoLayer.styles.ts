import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

export const Svg = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  z-index: 0;
`;

/** 새로 나타나는 영역·지역명의 페이드인 ($skipFadeIn 이면 바로 표시) */
const appear = ({ $skipFadeIn }: { $skipFadeIn: boolean }) =>
  $skipFadeIn
    ? null
    : css`
        animation: ${fadeIn} 0.25s ease-out;
      `;

export const RegionGroup = styled.g<{ $skipFadeIn: boolean }>`
  ${appear}
`;

/** 사진 로딩 전, 사진 기준 사각형 밖(작은 섬 등)을 채우는 배경 */
export const Placeholder = styled.path`
  fill: #e9e9ec;
`;

/** 영역 위 지역명. 위치(transform)는 RegionPhotoLayer 에서 지도 이동마다 갱신한다 */
export const Label = styled.span<{ $skipFadeIn: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  ${({ theme }) => theme.typography.caption11Bold};
  color: ${({ theme }) => theme.colors.grayScale[0]};
  white-space: nowrap;
  text-align: center;
  /* TODO: 디자인 확인 후 수정. 시안이 단계마다 다름 (시도: center 0 0 6px rgba(0, 0, 0, 0.5) / 시군구·읍면동: 0 1px 3px rgba(0, 0, 0, 0.9)) */
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  pointer-events: none;
  user-select: none;
  ${appear}
`;
