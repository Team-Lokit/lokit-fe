import { render } from '@testing-library/react';
import { forwardRef, useImperativeHandle, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MapView from '@/components/map/MapView';
import type { LocationState } from '@/types/map.type';

type MoveEvent = { viewState: LocationState };

type MapProps = {
  onMove?: (evt: MoveEvent) => void;
  onMoveEnd?: () => void;
};

const mapMock = vi.hoisted(() => {
  let latestProps: MapProps = {};
  return {
    flyTo: vi.fn(),
    /** 컴포넌트 밖 변수를 렌더 중에 직접 바꾸지 않도록 함수로 기록 (react-hooks/immutability) */
    recordProps: (props: MapProps) => {
      latestProps = props;
    },
    get props() {
      return latestProps;
    },
  };
});

vi.mock('react-map-gl/mapbox', () => ({
  Map: forwardRef(function MockMap(
    props: { children?: ReactNode; onMove?: () => void; onMoveEnd?: () => void },
    ref,
  ) {
    mapMock.recordProps(props);
    useImperativeHandle(ref, () => ({ flyTo: mapMock.flyTo }));
    return <div>{props.children}</div>;
  }),
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/theme/font', () => ({ pretendard: { style: { fontFamily: 'Pretendard' } } }));
vi.mock('@/components/map/regionBaseLayer/RegionBaseLayer', () => ({
  default: () => null,
}));
vi.mock('@/components/map/regionPhotoLayer/RegionPhotoLayer', () => ({
  default: () => null,
}));
vi.mock('@/components/map/regionPhotoLayer/useRegionPhotos', () => ({
  useRegionPhotos: () => ({
    regionPhotos: [],
    pinPhotos: [],
    handleRegionClick: () => {},
  }),
}));

const INITIAL: LocationState = { latitude: 35.5, longitude: 127.5, zoom: 5.5 };
const USER_MOVED: LocationState = { latitude: 33.4996, longitude: 126.5312, zoom: 9.6 };
const ALBUM_CENTER: LocationState = { latitude: 37.5665, longitude: 126.978, zoom: 11 };

const renderMapView = (locationState: LocationState) => {
  const onViewStateChange = vi.fn();
  const utils = render(
    <MapView
      locationState={locationState}
      pins={[]}
      onPinClick={() => {}}
      onViewStateChange={onViewStateChange}
    />,
  );
  const rerenderWith = (next: LocationState) =>
    utils.rerender(
      <MapView
        locationState={next}
        pins={[]}
        onPinClick={() => {}}
        onViewStateChange={onViewStateChange}
      />,
    );
  return { ...utils, rerenderWith, onViewStateChange };
};

/** 처음 그린 뒤 진행 중인 지도 애니메이션이 끝난 상태에서 시작 */
const renderSettledMapView = (locationState: LocationState) => {
  const view = renderMapView(locationState);
  mapMock.props.onMoveEnd?.();
  mapMock.flyTo.mockClear();
  return view;
};

/** 사용자가 지도를 움직인 상황 */
const userMoves = (view: LocationState) => {
  mapMock.props.onMove?.({ viewState: view });
  mapMock.props.onMoveEnd?.();
};

describe('MapView - 위치 변경 시 flyTo', () => {
  beforeEach(() => {
    mapMock.flyTo.mockClear();
  });

  it('처음 그릴 때는 이미 그 위치이므로 flyTo 하지 않는다', () => {
    renderMapView(INITIAL);

    expect(mapMock.flyTo).not.toHaveBeenCalled();
  });

  it('사용자가 움직인 위치가 되돌아 들어오면 flyTo 하지 않는다 (진행 중인 제스처를 끊지 않음)', () => {
    const { rerenderWith, onViewStateChange } = renderSettledMapView(INITIAL);

    userMoves(USER_MOVED);
    expect(onViewStateChange).toHaveBeenLastCalledWith(USER_MOVED);
    rerenderWith(USER_MOVED);

    expect(mapMock.flyTo).not.toHaveBeenCalled();
  });

  it('다른 위치(앨범 중심 등)가 들어오면 그 위치로 flyTo 한다', () => {
    const { rerenderWith } = renderSettledMapView(INITIAL);

    userMoves(USER_MOVED);
    rerenderWith(ALBUM_CENTER);

    expect(mapMock.flyTo).toHaveBeenCalledTimes(1);
    expect(mapMock.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [ALBUM_CENTER.longitude, ALBUM_CENTER.latitude],
        zoom: ALBUM_CENTER.zoom,
      }),
    );
  });

  it('flyTo 로 도착한 위치가 다시 들어와도 또 flyTo 하지 않는다', () => {
    const { rerenderWith } = renderSettledMapView(INITIAL);

    rerenderWith(ALBUM_CENTER);
    expect(mapMock.flyTo).toHaveBeenCalledTimes(1);
    rerenderWith({ ...ALBUM_CENTER });

    expect(mapMock.flyTo).toHaveBeenCalledTimes(1);
  });
});
