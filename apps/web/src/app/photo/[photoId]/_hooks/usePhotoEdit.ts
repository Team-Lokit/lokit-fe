import { useUpdate, getGetPhotoDetailQueryKey } from '@repo/api-client';
import { invalidateCalendarQueries } from '@/utils/calendarQuery';
import { clearMapViewsForPhotoChange } from '@/utils/mapViewStorage';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useToast } from '@/components/toast/ToastProvider';
import { usePhotoContext } from '@/app/photo/_contexts/PhotoContext';
import type { PhotoLocation } from '@/app/photo/add/_types/photo';

interface EditData {
  photoId: number;
  memo?: string;
  albumId?: number | null;
  location: PhotoLocation;
}

const usePhotoEdit = () => {
  const { editingPhotoId, setEditingPhotoId, initPhotoEditState } = usePhotoContext();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  // 수정 전 사진이 속한 앨범 (앨범에서 들어온 경우만 알 수 있음)
  const albumIdParam = useSearchParams().get('albumId');
  const originalAlbumId = albumIdParam ? Number(albumIdParam) : undefined;

  // editingPhotoId가 있으면 수정 중인 상태
  const isEditing = editingPhotoId !== null;

  const { mutate: updatePhoto, isPending: isSaving } = useUpdate({
    mutation: {
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({
          queryKey: getGetPhotoDetailQueryKey(variables.id),
        });
        // 위치·앨범이 바뀌었을 수 있으므로, 돌아간 지도가 예전 위치로 시작하지 않도록
        clearMapViewsForPhotoChange(originalAlbumId, variables.data.albumId);
        // 앨범 이동 시 앨범 캘린더 반영
        invalidateCalendarQueries(queryClient);
        showToast('기록이 수정되었어요');
        setEditingPhotoId(null);
        initPhotoEditState({});
      },
      onError: (error) => {
        console.error('사진 수정 실패:', error);
        showToast('수정에 실패했어요. 다시 시도해주세요');
      },
    },
  });

  const openEditOverlay = (photoId: number) => {
    setEditingPhotoId(photoId);
  };

  const closeEditOverlay = () => {
    setEditingPhotoId(null);
    initPhotoEditState({});
  };

  const saveEdit = (data: EditData) => {
    updatePhoto({
      id: data.photoId,
      data: {
        description: data.memo,
        albumId: data.albumId as number | undefined,
        latitude: data.location.latitude,
        longitude: data.location.longitude,
      },
    });
  };

  return {
    isEditing,
    isSaving,
    editingPhotoId,
    openEditOverlay,
    closeEditOverlay,
    saveEdit,
  };
};

export default usePhotoEdit;
