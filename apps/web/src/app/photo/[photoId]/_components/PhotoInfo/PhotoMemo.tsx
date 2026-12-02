import { useEffect, useRef, useState } from 'react';
import * as S from './PhotoInfo.styles';

interface PhotoMemoProps {
  text: string;
}

/** 2줄을 넘으면 접어두고 '더보기'로 펼치는 메모 */
const PhotoMemo = ({ text }: PhotoMemoProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showMoreButton, setShowMoreButton] = useState(false);
  const memoRef = useRef<HTMLParagraphElement>(null);

  // 메모가 2줄을 초과하는지 확인
  useEffect(() => {
    if (!memoRef.current) return;
    const style = getComputedStyle(memoRef.current);
    const lineHeight = parseInt(style.lineHeight) || parseInt(style.fontSize) * 1.2;
    setShowMoreButton(memoRef.current.scrollHeight > lineHeight * 2);
  }, [text]);

  return (
    <S.MemoWrapper>
      <S.Memo ref={memoRef} $isExpanded={isExpanded}>
        {text}
      </S.Memo>
      {showMoreButton && !isExpanded && (
        <S.MoreButton onClick={() => setIsExpanded(true)}>더보기</S.MoreButton>
      )}
    </S.MemoWrapper>
  );
};

export default PhotoMemo;
