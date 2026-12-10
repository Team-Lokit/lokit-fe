import styled from '@emotion/styled';

/** 업로더 정보 + 메모 */
export const ContainerA = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const UploaderInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const ProfileImage = styled.img`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.grayScale[600]};
  object-fit: cover;
  flex-shrink: 0;
`;

export const UploaderName = styled.span`
  ${({ theme }) => theme.typography.body14Medium}
  color: ${({ theme }) => theme.colors.grayScale[0]};
  text-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
`;

export const MemoWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

export const Memo = styled.p<{ $isExpanded?: boolean }>`
  ${({ theme }) => theme.typography.body14Regular}
  color: ${({ theme }) => theme.colors.grayScale[0]};
  text-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;

  ${({ $isExpanded }) =>
    !$isExpanded &&
    `
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  `}
`;

export const MoreButton = styled.button`
  ${({ theme }) => theme.typography.body14Regular}
  color: ${({ theme }) => theme.colors.grayScale[400]};
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  align-self: flex-start;

  &:active {
    opacity: 0.7;
  }
`;

/** 정보 조회 실패 안내 + 다시 시도 칩 */
export const ErrorInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

/** 아이콘 + 안내 문구 */
export const ErrorMessage = styled.p`
  ${({ theme }) => theme.typography.body14Regular}
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: ${({ theme }) => theme.colors.grayScale[0]};
  text-shadow: 0 0 6px rgba(0, 0, 0, 0.5);

  svg {
    flex-shrink: 0;
  }
`;

/** 날짜 · 주소 · 앨범 · 댓글 칩 */
export const ContainerB = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  overflow-x: auto;
`;

export const ChipIcon = styled.div`
  display: flex;
  align-items: center;
  width: 12px;
  height: 12px;
  color: ${({ theme }) => theme.colors.grayScale[100]};
`;

/** 칩 줄(가로 스크롤)에서 스켈레톤이 줄어들지 않도록 감싼다 */
export const ChipSkeleton = styled.div`
  display: flex;
  flex-shrink: 0;
`;
