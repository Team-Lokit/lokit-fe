import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import usePhotoData from '@/app/photo/[photoId]/_hooks/usePhotoData';
import usePhotoSlider from '@/app/photo/[photoId]/_hooks/usePhotoSlider';
import { ROUTES } from '@/constants/routes';
import { server } from './msw-server';

const CLUSTER_ID = 'sgg_41110';
const ALBUM_ID = 3;

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
};

/** 백엔드처럼 albumId가 있으면 해당 앨범 사진만, 없으면 클러스터의 모든 사진을 내려준다 */
const mockClusterPhotos = () =>
  server.use(
    http.get('*/photos/:id', ({ params }) =>
      HttpResponse.json({ id: Number(params.id) }),
    ),
    http.get(`*/map/clusters/${CLUSTER_ID}/photos`, ({ request }) => {
      const albumId = new URL(request.url).searchParams.get('albumId');
      const photos = [
        { id: 1, albumId: ALBUM_ID, takenAt: '2026-01-02T00:00:00' },
        { id: 2, albumId: 99, takenAt: '2026-01-01T00:00:00' },
      ];
      return HttpResponse.json(
        photos.filter((photo) => !albumId || photo.albumId === Number(albumId)),
      );
    }),
  );

describe('클러스터 사진 앨범 필터', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('앨범을 선택하고 들어오면 그 앨범의 클러스터 사진만 보여준다', async () => {
    mockClusterPhotos();
    const { result } = renderHook(
      () =>
        usePhotoData({
          photoId: 1,
          clusterIdFromQuery: CLUSTER_ID,
          albumIdFromQuery: ALBUM_ID,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.photos.map(({ id }) => id)).toEqual([1]));
  });

  it('앨범 없이 들어오면 클러스터의 모든 사진을 보여준다', async () => {
    mockClusterPhotos();
    const { result } = renderHook(
      () => usePhotoData({ photoId: 1, clusterIdFromQuery: CLUSTER_ID }),
      { wrapper: createWrapper() },
    );

    await waitFor(() =>
      expect(result.current.photos.map(({ id }) => id)).toEqual([1, 2]),
    );
  });

  it('사진을 넘겨도 URL에 클러스터와 앨범이 함께 남는다', () => {
    const photos = [{ id: 1 }, { id: 2 }];
    const { result } = renderHook(() =>
      usePhotoSlider({
        photos,
        initialPhotoId: 1,
        clusterIdFromQuery: CLUSTER_ID,
        albumIdFromQuery: ALBUM_ID,
      }),
    );
    // jsdom에는 scrollTo가 없어 썸네일 컨테이너를 연결하지 않은 채 이동만 확인한다
    act(() => result.current.handleNextPhoto());

    const query = new URLSearchParams(window.location.search);
    expect(window.location.pathname).toBe('/photo/2');
    expect(query.get('clusterId')).toBe(CLUSTER_ID);
    expect(query.get('albumId')).toBe(String(ALBUM_ID));
  });

  it('사진 상세 주소에 선택한 앨범을 담고, 없으면 뺀다', () => {
    const withAlbum = new URL(
      ROUTES.PHOTO.VIEW_WITH_CLUSTER(1, CLUSTER_ID, {
        albumId: ALBUM_ID,
        source: 'album_detail',
      }),
      'http://localhost',
    );
    expect(withAlbum.pathname).toBe('/photo/1');
    expect(Object.fromEntries(withAlbum.searchParams)).toEqual({
      clusterId: CLUSTER_ID,
      albumId: String(ALBUM_ID),
      source: 'album_detail',
    });

    const withoutAlbum = new URL(
      ROUTES.PHOTO.VIEW_WITH_CLUSTER(1, CLUSTER_ID, { source: 'home_map' }),
      'http://localhost',
    );
    expect(withoutAlbum.searchParams.has('albumId')).toBe(false);
  });
});
