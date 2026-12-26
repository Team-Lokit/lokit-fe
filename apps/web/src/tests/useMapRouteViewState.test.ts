import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMapRouteViewState } from '@/app/_hooks/useMapRouteViewState';
import { DEFAULT_LOCATION } from '@/app/constants';

vi.mock('@/app/_hooks/useRestoredMapView', () => ({
  useRestoredMapView: () => ({
    restoredView: null,
    trackView: vi.fn(),
    saveViewForReturn: vi.fn(),
  }),
}));

const MOVED_VIEW = { latitude: 35.1796, longitude: 129.0756, zoom: 12.4 };
/** 지도를 움직이는 동안 뷰 상태 반영을 늦추는 시간 */
const DEBOUNCE_MS = 150;

describe('useMapRouteViewState - 지도 이동 → 뷰 상태(사진 API 호출) 반영', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('움직이는 동안에는 디바운스 시간이 지나야 반영한다', () => {
    const { result } = renderHook(() => useMapRouteViewState());

    act(() => result.current.handleViewStateChange(MOVED_VIEW));
    act(() => vi.advanceTimersByTime(DEBOUNCE_MS - 1));
    expect(result.current.viewState).toEqual(DEFAULT_LOCATION);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.viewState).toEqual(MOVED_VIEW);
  });

  it('이동이 끝나면 디바운스를 기다리지 않고 바로 반영한다', () => {
    const { result } = renderHook(() => useMapRouteViewState());

    act(() => result.current.handleViewStateChange(MOVED_VIEW));
    act(() => result.current.flushViewStateChange());

    expect(result.current.viewState).toEqual(MOVED_VIEW);
  });

  it('바로 반영한 뒤에는 남은 타이머가 다시 반영하지 않는다', () => {
    const { result } = renderHook(() => useMapRouteViewState());

    act(() => result.current.handleViewStateChange(MOVED_VIEW));
    act(() => result.current.flushViewStateChange());
    const flushed = result.current.viewState;

    act(() => vi.advanceTimersByTime(DEBOUNCE_MS));
    expect(result.current.viewState).toBe(flushed);
  });

  it('기다리는 뷰 상태가 없으면 이동이 끝나도 바꾸지 않는다 (프로그램 이동 등)', () => {
    const { result } = renderHook(() => useMapRouteViewState());
    const before = result.current.viewState;

    act(() => result.current.flushViewStateChange());

    expect(result.current.viewState).toBe(before);
  });
});
