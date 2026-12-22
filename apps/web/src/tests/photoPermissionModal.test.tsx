import { ThemeProvider } from '@emotion/react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/utils/bridge/openAppSettingsFromBridge', () => ({
  openAppSettingsFromBridge: vi.fn(),
}));

import PhotoPermissionModal from '@/app/_components/photoPermissionModal/PhotoPermissionModal';
import { theme } from '@/theme';
import { openAppSettingsFromBridge } from '@/utils/bridge/openAppSettingsFromBridge';

const wrapper = ({ children }: { children: ReactNode }) => (
  <ThemeProvider theme={theme}>{children}</ThemeProvider>
);

describe('PhotoPermissionModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Modal은 #modal-root로 포털을 띄운다
    document.body.innerHTML = '<div id="modal-root"></div>';
  });

  it('출처가 없으면 렌더링하지 않는다', () => {
    render(<PhotoPermissionModal source={null} onClose={vi.fn()} />, { wrapper });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('갤러리 권한 안내를 보여준다', () => {
    render(<PhotoPermissionModal source="library" onClose={vi.fn()} />, { wrapper });

    expect(screen.getByText('사진 접근 권한이 필요해요')).toBeInTheDocument();
  });

  it('카메라 권한 안내를 보여준다', () => {
    render(<PhotoPermissionModal source="camera" onClose={vi.fn()} />, { wrapper });

    expect(screen.getByText('카메라 권한이 필요해요')).toBeInTheDocument();
  });

  it('설정으로 이동을 누르면 앱 설정을 열고 모달을 닫는다', () => {
    const onClose = vi.fn();
    render(<PhotoPermissionModal source="library" onClose={onClose} />, { wrapper });

    fireEvent.click(screen.getByText('설정으로 이동'));

    expect(openAppSettingsFromBridge).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
