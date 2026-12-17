import { ApiError } from '@repo/api-client';
import Button from '@/components/buttons/button/Button';
import * as S from './PhotoLoadError.styles';

interface PhotoLoadErrorProps {
  error: unknown;
  onRetry: () => void;
  isRetrying: boolean;
}

/**
 * 사진 상세 조회가 자동 재요청 후에도 실패했을 때 사진 자리에 보여주는 안내
 * - 404: 그사이 사진이 삭제된 경우라 다시 시도해도 소용없으므로 안내만 한다.
 * - 그 외(네트워크 · 5xx): 다시 시도 버튼을 둔다.
 */
const PhotoLoadError = ({ error, onRetry, isRetrying }: PhotoLoadErrorProps) => {
  const isDeleted = isDeletedPhotoError(error);

  return (
    <S.Card>
      <S.Content>
        <S.Message>
          {isDeleted ? '삭제된 사진이에요' : '사진 정보를 불러오지 못했어요'}
        </S.Message>
        {!isDeleted && (
          <Button
            text="다시 시도"
            size="small"
            variant="primary"
            onClick={onRetry}
            disabled={isRetrying}
          />
        )}
      </S.Content>
    </S.Card>
  );
};

export const isDeletedPhotoError = (error: unknown) =>
  error instanceof ApiError && error.code === 404;

export default PhotoLoadError;
