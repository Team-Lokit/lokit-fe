import styled from '@emotion/styled';
import type { Theme } from '@emotion/react';
import { HEADER_GRADIENT_HEIGHT, HEADER_PADDING } from './Header.constants';
import type { HeaderBackground } from './HeaderBase';

/** default 배경은 헤더보다 길게 내려와야 해서 ::before로 그린다 */
const BACKGROUNDS: Record<HeaderBackground, (theme: Theme) => string> = {
  default: () => 'transparent',
  transparent: () => 'transparent',
  dim: () => 'linear-gradient(180deg, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0) 100%)',
};

export const Container = styled.header<{
  $background: HeaderBackground;
  fixed?: boolean;
}>`
  position: relative;
  /* ::before 그라디언트를 헤더 내용 뒤에 두기 위한 쌓임 맥락 */
  isolation: isolate;
  display: flex;
  align-items: center;
  width: 100%;
  height: 60px;
  padding: ${HEADER_PADDING};
  background: ${({ theme, $background, fixed }) =>
    fixed ? theme.colors.blackOpacity[100] : BACKGROUNDS[$background](theme)};

  ${({ theme, $background, fixed }) =>
    !fixed &&
    $background === 'default' &&
    `
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: ${HEADER_GRADIENT_HEIGHT}px;
        background: ${theme.colors.gradient.header};
        pointer-events: none;
        z-index: -1;
      }
    `}

  ${({ fixed, theme }) =>
    fixed &&
    `
      position: fixed;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      max-width: ${theme.layout.maxWidth};
      z-index: 10;
    `}
`;

export const LeftSection = styled.div`
  display: flex;
  align-items: center;
  min-width: 60px;
  flex-shrink: 0;
`;

export const CenterSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
  overflow: hidden;
`;

export const RightSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 60px;
  flex-shrink: 0;
`;

export const Title = styled.h1`
  ${({ theme }) => theme.typography.heading18Bold}
  color: ${({ theme }) => theme.colors.grayScale[0]};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
`;
