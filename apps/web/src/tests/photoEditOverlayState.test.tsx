import type { ReactNode } from 'react';
import { ThemeProvider } from '@emotion/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnimatePresence } from 'framer-motion';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { PhotoProvider, usePhotoContext } from '@/app/photo/_contexts/PhotoContext';
import { theme } from '@/theme';
import PhotoEditOverlay from '@/app/photo/[photoId]/_components/PhotoEditOverlay';
import { server } from './msw-server';

const PHOTOS = {
  1: { memo: '사료 맛있겠다', albumName: '고양이' },
  2: { memo: '오늘 점심', albumName: '밥집' },
  3: { memo: '산책', albumName: '기본 앨범' },
} as const;

/** 선택 가능한 앨범 (기본 앨범은 서버가 빼고 내려준다) */
const SELECTABLE_ALBUMS = [
  { id: 10, title: '고양이', photoCount: 1 },
  { id: 20, title: '밥집', photoCount: 1 },
];

const mockPhotoDetails = () =>
  server.use(
    http.get('*/photos/:id', ({ params }) => {
      const id = Number(params.id) as keyof typeof PHOTOS;
      return HttpResponse.json({
        id,
        url: `https://example.com/${id}.jpg`,
        description: PHOTOS[id].memo,
        albumName: PHOTOS[id].albumName,
        latitude: 37.5 + id,
        longitude: 127 + id,
        address: `주소 ${id}`,
        isEditable: true,
      });
    }),
    http.get('*/albums/selectable', () =>
      HttpResponse.json({ albums: SELECTABLE_ALBUMS }),
    ),
  );

/** 사진 상세 페이지처럼 수정 오버레이를 AnimatePresence로 열고 닫는다 (usePhotoEdit과 같은 방식) */
const EditHarness = ({ onSave = () => {} }: { onSave?: () => void }) => {
  const { editingPhotoId, setEditingPhotoId, initPhotoEditState } = usePhotoContext();
  const close = () => {
    setEditingPhotoId(null);
    initPhotoEditState({});
  };

  return (
    <>
      <button onClick={() => setEditingPhotoId(1)}>1번 수정</button>
      <button onClick={() => setEditingPhotoId(2)}>2번 수정</button>
      <button onClick={() => setEditingPhotoId(3)}>3번 수정</button>
      <AnimatePresence>
        {editingPhotoId && (
          <PhotoEditOverlay photoId={editingPhotoId} onClose={close} onSave={onSave} />
        )}
      </AnimatePresence>
      <button onClick={close}>닫기</button>
    </>
  );
};

const renderWithProviders = (ui: ReactNode) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <PhotoProvider>{ui}</PhotoProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
};

describe('사진 수정 오버레이 - 다른 사진의 메모 미노출', () => {
  it('한 사진의 수정을 닫고 다른 사진의 수정을 열면, 그 사진의 메모가 보인다', async () => {
    mockPhotoDetails();
    const user = userEvent.setup();
    renderWithProviders(<EditHarness />);

    await user.click(screen.getByText('1번 수정'));
    expect(await screen.findByText(PHOTOS[1].memo)).toBeInTheDocument();

    await user.click(screen.getByText('닫기'));
    await waitFor(() =>
      expect(screen.queryByText(PHOTOS[1].memo)).not.toBeInTheDocument(),
    );

    await user.click(screen.getByText('2번 수정'));
    expect(await screen.findByText(PHOTOS[2].memo)).toBeInTheDocument();
    expect(screen.queryByText(PHOTOS[1].memo)).not.toBeInTheDocument();
  });

  it('수정 화면의 앨범 칩에 사진이 속한 앨범이 보인다', async () => {
    mockPhotoDetails();
    const user = userEvent.setup();
    renderWithProviders(<EditHarness />);

    await user.click(screen.getByText('2번 수정'));
    expect(await screen.findByText(PHOTOS[2].albumName)).toBeInTheDocument();
  });

  it('앨범을 건드리지 않고 저장하면 원래 앨범이 유지된다', async () => {
    mockPhotoDetails();
    const onSave = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<EditHarness onSave={onSave} />);

    await user.click(screen.getByText('2번 수정'));
    await screen.findByText(PHOTOS[2].albumName);
    await user.click(screen.getByRole('button', { name: '저장' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ albumId: 20 }));
  });

  it('기본 앨범의 사진은 앨범 지정 없이 저장된다', async () => {
    mockPhotoDetails();
    const onSave = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<EditHarness onSave={onSave} />);

    await user.click(screen.getByText('3번 수정'));
    await screen.findByText(PHOTOS[3].memo);
    await user.click(screen.getByRole('button', { name: '저장' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ albumId: undefined }));
  });
});
