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

/**
 * 경계 테두리: 어두운 외곽선(OutlineHalo) 위에 흰 선(Outline)을 겹쳐 그린다.
 * 밝은 지도 배경과 어두운 사진 어느 쪽에서도 경계가 보이게 하기 위함
 */
export const OutlineHalo = styled.path`
  fill: none;
  stroke: rgba(0, 0, 0, 0.2);
  stroke-width: 3px;
  stroke-linejoin: round;
  animation: ${fadeIn} 0.25s ease-out;
`;

/** 영역 위 지역명. 위치(transform)는 RegionPhotoLayer 에서 지도 이동마다 갱신한다 */
export const Label = styled.span`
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
  animation: ${fadeIn} 0.25s ease-out;
`;

export const Outline = styled.path`
  fill: none;
  stroke: #ffffff;
  stroke-width: 1.5px;
  stroke-linejoin: round;
  animation: ${fadeIn} 0.25s ease-out;
`;
