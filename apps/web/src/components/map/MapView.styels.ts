import styled from '@emotion/styled';
import { MAP_BASE_STYLE } from '@/constants/map';

export const Wrapper = styled.div`
  width: 100%;
  height: 100dvh;
  background-color: ${MAP_BASE_STYLE.FOCUSED_REGION_FILL_COLOR};

  .mapboxgl-canvas {
    opacity: 0;
    transition: opacity 0.2s ease-out;
  }

  &[data-base-ready='true'] .mapboxgl-canvas {
    opacity: 1;
  }

  .mapboxgl-ctrl-logo {
    display: none !important;
  }
`;
