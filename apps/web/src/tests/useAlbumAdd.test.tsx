import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import useAlbumAdd from '@/app/_hooks/useAlbumAdd';
import { server } from './msw-server';

vi.mock('@/components/toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe('useAlbumAdd - 앨범명 입력값 초기화', () => {
  it('앨범 생성에 성공하면 입력한 앨범명을 비운다', async () => {
    server.use(http.post('*/albums', () => HttpResponse.json({ id: 1 })));
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useAlbumAdd({ onSuccess }), {
      wrapper: createWrapper(),
    });

    act(() => result.current.setAlbumName('제주 여행'));
    act(() => result.current.confirmAdd());

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(result.current.albumName).toBe('');
  });

  it('앨범 생성에 실패하면 입력한 앨범명을 유지한다', async () => {
    server.use(
      http.post('*/albums', () =>
        HttpResponse.json({ errorCode: 'ALBUM_003' }, { status: 409 }),
      ),
    );
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useAlbumAdd({ onSuccess }), {
      wrapper: createWrapper(),
    });

    act(() => result.current.setAlbumName('제주 여행'));
    act(() => result.current.confirmAdd());

    await waitFor(() => expect(result.current.isCreating).toBe(false));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(result.current.albumName).toBe('제주 여행');
  });
});
