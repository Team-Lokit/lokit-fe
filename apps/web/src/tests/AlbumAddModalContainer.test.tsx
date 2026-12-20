import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AlbumAddModalContainer } from '@/app/_components/albumAddModal/AlbumAddModalContainer';

vi.mock('@/components/toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('@/lib/analytics', () => ({
  track: vi.fn(),
}));

// 컨테이너의 입력값 상태만 검증하므로 화면 컴포넌트는 단순 input 으로 대체한다
vi.mock('@/app/_components/albumAddModal/AlbumAddModal', () => ({
  default: ({
    isOpen,
    albumName,
    onChangeAlbumName,
  }: {
    isOpen: boolean;
    albumName: string;
    onChangeAlbumName: (value: string) => void;
  }) =>
    isOpen ? (
      <input
        aria-label="앨범명"
        value={albumName}
        onChange={(e) => onChangeAlbumName(e.target.value)}
      />
    ) : null,
}));

const queryClient = new QueryClient();
const Wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('AlbumAddModalContainer - 모달 열릴 때 입력값 초기화', () => {
  it('입력 중 취소하고 다시 열면 앨범명 입력값이 비어 있다', () => {
    const { rerender } = render(
      <AlbumAddModalContainer isOpen onClose={vi.fn()} currentAlbumCount={0} />,
      { wrapper: Wrapper },
    );

    fireEvent.change(screen.getByLabelText('앨범명'), {
      target: { value: '제주 여행' },
    });
    expect(screen.getByLabelText('앨범명')).toHaveValue('제주 여행');

    rerender(
      <AlbumAddModalContainer isOpen={false} onClose={vi.fn()} currentAlbumCount={0} />,
    );
    rerender(<AlbumAddModalContainer isOpen onClose={vi.fn()} currentAlbumCount={0} />);

    expect(screen.getByLabelText('앨범명')).toHaveValue('');
  });
});
