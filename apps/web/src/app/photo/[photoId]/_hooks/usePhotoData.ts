import { useMemo } from 'react';
import {
  useGetPhotoDetail,
  getGetPhotoDetailQueryOptions,
  useGetPhotos,
  useGetDayPhotos,
  getGetDayPhotosQueryKey,
  useGetClusterPhotos,
  getGetClusterPhotosQueryOptions,
  getGetPhotosQueryKey,
  type PhotoResponse,
  type ClusterPhotoResponse,
} from '@repo/api-client';

interface UsePhotoDataProps {
  photoId: number;
  albumIdFromQuery?: number;
  clusterIdFromQuery?: string;
  /** 캘린더에서 진입한 날짜(YYYY-MM-DD). 있으면 해당 날짜 사진 목록을 슬라이더에 사용 */
  dateFromQuery?: string;
  /** false이면 모든 API 호출 건너뜀 (pending 사진 모드) */
  enabled?: boolean;
}

const convertClusterPhotoToPhotoResponse = (
  photo: ClusterPhotoResponse,
): PhotoResponse => ({
  id: photo.id,
  url: photo.url,
  takenAt: photo.takenAt,
  location: {
    longitude: photo.longitude,
    latitude: photo.latitude,
  },
  description: undefined,
});

const sortPhotosByDate = (photos: PhotoResponse[]): PhotoResponse[] => {
  return [...photos].sort((a, b) => {
    const dateA = a.takenAt ? new Date(a.takenAt).getTime() : 0;
    const dateB = b.takenAt ? new Date(b.takenAt).getTime() : 0;
    return dateB - dateA;
  });
};

const usePhotoData = ({
  photoId,
  albumIdFromQuery,
  clusterIdFromQuery,
  dateFromQuery,
  enabled = true,
}: UsePhotoDataProps) => {
  const shouldFetchPhotoDetail = enabled && photoId > 0;

  const photoDetailId = shouldFetchPhotoDetail ? photoId : 0;
  const { data: apiPhotoDetail, isLoading: isApiLoading } = useGetPhotoDetail(
    photoDetailId,
    {
      query: {
        ...getGetPhotoDetailQueryOptions(photoDetailId),
        enabled: shouldFetchPhotoDetail,
      },
    },
  );

  const clusterIdForFetch = clusterIdFromQuery ?? '';
  const clusterPhotosParams = albumIdFromQuery
    ? { albumId: albumIdFromQuery }
    : undefined;
  const { data: clusterPhotosData } = useGetClusterPhotos(
    clusterIdForFetch,
    clusterPhotosParams,
    {
      query: {
        ...getGetClusterPhotosQueryOptions(clusterIdForFetch, clusterPhotosParams),
        enabled: enabled && !!clusterIdFromQuery,
      },
    },
  );

  const firstClusterPhoto = clusterPhotosData?.[0];
  const clusterFallbackPhotoDetail = firstClusterPhoto
    ? convertClusterPhotoToPhotoResponse(firstClusterPhoto)
    : undefined;

  const photoDetail = apiPhotoDetail || clusterFallbackPhotoDetail;
  const isPhotoLoading = shouldFetchPhotoDetail ? isApiLoading : false;

  const { data: albumPhotos } = useGetPhotos(albumIdFromQuery ?? 0, {
    query: {
      queryKey: getGetPhotosQueryKey(albumIdFromQuery),
      enabled: enabled && !!albumIdFromQuery && !clusterIdFromQuery && !dateFromQuery,
    },
  });

  const dayPhotosParams = albumIdFromQuery ? { albumId: albumIdFromQuery } : undefined;
  const { data: dayPhotos } = useGetDayPhotos(dateFromQuery ?? '', dayPhotosParams, {
    query: {
      queryKey: getGetDayPhotosQueryKey(dateFromQuery ?? '', dayPhotosParams),
      enabled: enabled && !!dateFromQuery && !clusterIdFromQuery,
    },
  });

  const photos = useMemo(() => {
    let photoList: PhotoResponse[] = [];

    // 클러스터 사진 우선
    if (clusterPhotosData && Array.isArray(clusterPhotosData)) {
      photoList = clusterPhotosData.map(convertClusterPhotoToPhotoResponse);
    } else if (dateFromQuery) {
      photoList = (dayPhotos?.photos ?? []).map(({ id, url, takenAt }) => ({
        id,
        url,
        takenAt,
      }));
    } else if (albumPhotos?.albums?.[0]?.photos) {
      photoList = albumPhotos.albums[0].photos;
    }

    // 날짜순 정렬
    return sortPhotosByDate(photoList);
  }, [clusterPhotosData, dateFromQuery, dayPhotos, albumPhotos]);

  return {
    photoDetail,
    photos,
    isPhotoLoading,
  };
};

export default usePhotoData;
