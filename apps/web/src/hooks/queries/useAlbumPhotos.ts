import {
  getGetPhotosQueryKey,
  useGetPhotos,
  type AlbumWithPhotosResponse,
} from '@repo/api-client';
import { useAuth } from '@/stores/auth/AuthContext';

export const useAlbumPhotos = (albumId: number | null) => {
  // enabled를 직접 넘기면 비로그인 기본값(API 쿼리 끔)보다 우선하므로 여기서도 로그인 여부를 함께 본다
  const { isLoggedIn } = useAuth();
  const response = useGetPhotos(albumId ?? 0, {
    query: {
      queryKey: getGetPhotosQueryKey(albumId ?? 0),
      enabled: albumId !== null && isLoggedIn,
    },
  });

  const albumDetail: AlbumWithPhotosResponse | null = response.data?.albums?.[0] ?? null;

  return {
    albumDetail,
    isLoading: response.isLoading,
    isError: response.isError,
    error: response.error,
  };
};
