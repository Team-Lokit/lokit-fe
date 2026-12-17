import styled from '@emotion/styled';

/** 사진 자리를 채우는 빈 카드 */
export const Card = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: ${({ theme }) => theme.colors.blueWhiteOpacity.border10};
`;

/** 안내 문구 + 다시 시도 버튼. 사진 넘기기 터치 영역보다 위에 둬서 버튼이 눌리게 한다 */
export const Content = styled.div`
  position: relative;
  z-index: 25;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
`;

export const Message = styled.p`
  ${({ theme }) => theme.typography.body16Regular}
  margin: 0;
  color: ${({ theme }) => theme.colors.grayScale[300]};
  text-align: center;
`;
