import { keyframes } from '@emotion/react';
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

export const RegionGroup = styled.g`
  animation: ${fadeIn} 0.25s ease-out;
`;

/** 사진 로딩 전, 사진 기준 사각형 밖(작은 섬 등)을 채우는 배경 */
export const Placeholder = styled.path`
  fill: #e9e9ec;
`;
