import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { useMapMe } from '@/hooks/queries/useMapMe';
import { MAP_REGION_CONFIG } from '@/constants/map';
import { server } from './msw-server';

vi.mock('@/hooks/analytics/useIdentifyUser', () => ({
  useIdentifyUser: () => {},
}));

const CENTER = { latitude: 37.5665, longitude: 126.978 };

/** 백엔드처럼 요청 줌이 15 이상이면 개별 사진, 아니면 읍·면·동 클러스터를 내려준다 */
const mockMapMe = (requestedZooms: number[]) =>
  server.use(
    http.get('*/map/me', ({ request }) => {
      const zoom = Number(new URL(request.url).searchParams.get('zoom'));
      requestedZooms.push(zoom);
      const isPhotoLevel = zoom >= 15;
      return HttpResponse.json({
        albums: [],
        clusters: isPhotoLevel
          ? []
          : [
              {
                clusterId: 'emd_11110515',
                regionName: '청운효자동',
                count: 3,
                thumbnailUrl: 'https://example.com/emd.jpg',
                ...CENTER,
              },
            ],
        photos: isPhotoLevel
          ? [{ id: 1, thumbnailUrl: 'https://example.com/1.jpg', ...CENTER }]
          : [],
      });
    }),
  );

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe('useMapMe - 줌 15 이상에서도 영역 모양 유지', () => {
  it.each([15, 17.3, 20])(
    '줌 %s 에서도 핀 대신 읍·면·동 영역으로 표시할 클러스터를 받는다',
    async (zoom) => {
      const requestedZooms: number[] = [];
      mockMapMe(requestedZooms);

      const { result } = renderHook(() => useMapMe({ ...CENTER, zoom }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.mapPins).toHaveLength(1));

      expect(requestedZooms.every((z) => z < 15)).toBe(true);
      expect(result.current.mapPins[0]).toMatchObject({
        isCluster: true,
        regionLevel: 'emd',
        clusterId: 'emd_11110515',
      });
    },
  );

  it('줌 15 미만에서는 보고 있는 줌 그대로 요청한다', async () => {
    const requestedZooms: number[] = [];
    mockMapMe(requestedZooms);
    const zoom = MAP_REGION_CONFIG.LEVEL_MIN_ZOOM.emd + 1.5;

    const { result } = renderHook(() => useMapMe({ ...CENTER, zoom }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.mapPins).toHaveLength(1));
    expect(requestedZooms).toEqual([zoom]);
  });

  it('마지막으로 받은 데이터 버전을 다음 요청에 함께 보낸다', async () => {
    const sentVersions: (string | null)[] = [];
    server.use(
      http.get('*/map/me', ({ request }) => {
        sentVersions.push(new URL(request.url).searchParams.get('lastDataVersion'));
        return HttpResponse.json({ albums: [], clusters: [], dataVersion: 7 });
      }),
    );

    const { rerender } = renderHook(({ zoom }) => useMapMe({ ...CENTER, zoom }), {
      wrapper: createWrapper(),
      initialProps: { zoom: 10 },
    });
    await waitFor(() => expect(sentVersions).toHaveLength(1));

    rerender({ zoom: 11 });
    await waitFor(() => expect(sentVersions).toHaveLength(2));

    expect(sentVersions).toEqual([null, '7']);
  });
});
