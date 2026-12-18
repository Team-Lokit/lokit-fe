'use client';

import { useRouter } from 'next/navigation';
import ChevronLeftSvg from '@/assets/images/chevronLeft.svg';
import HeaderBase from '../base/HeaderBase';
import HeaderIconButton from '../base/HeaderIconButton';

export interface BackHeaderProps {
  /** 뒤로가기 버튼 표시 여부 */
  showBackButton?: boolean;
  /** 뒤로가기 클릭 동작 (기본: 브라우저 뒤로가기) */
  onClickBack?: () => void;
}

/** 뒤로가기 버튼만 있는 헤더 */
const BackHeader = ({ showBackButton = true, onClickBack }: BackHeaderProps) => {
  const router = useRouter();

  return (
    <HeaderBase
      background="transparent"
      left={
        showBackButton && (
          <HeaderIconButton
            icon={ChevronLeftSvg}
            onClick={onClickBack ?? (() => router.back())}
            aria-label="뒤로가기"
          />
        )
      }
    />
  );
};

export default BackHeader;
