import { render } from '@testing-library/react';
import { forwardRef, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MapView from '@/components/map/MapView';

type MapProps = {
  dragRotate?: boolean;
  touchPitch?: boolean;
  pitchWithRotate?: boolean;
  onLoad?: (evt: { target: unknown }) => void;
};

const mapMock = vi.hoisted(() => {
  let latestProps: MapProps = {};
  return {
    recordProps: (props: MapProps) => {
      latestProps = props;
    },
    get props() {
      return latestProps;
    },
  };
});

vi.mock('react-map-gl/mapbox', () => ({
  Map: forwardRef(function MockMap(props: MapProps & { children?: ReactNode }) {
    mapMock.recordProps(props);
    return <div>{props.children}</div>;
  }),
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
    handleRegionClick: () => {},
  }),
}));

const renderMapView = () =>
  render(
    <MapView
      locationState={{ latitude: 35.5, longitude: 127.5, zoom: 5.5 }}
      regions={[]}
      onRegionClick={() => {}}
    />,
  );

describe('MapView - 회전 방지', () => {
  beforeEach(() => {
    mapMock.recordProps({});
  });

  it('마우스 우클릭·Ctrl 드래그로 지도가 회전하지 않는다', () => {
    renderMapView();

    expect(mapMock.props.dragRotate).toBe(false);
    expect(mapMock.props.pitchWithRotate).toBe(false);
    expect(mapMock.props.touchPitch).toBe(false);
  });

  it('지도가 로드되면 핀치 확대·키보드 조작에서 회전을 끈다 (확대는 유지)', () => {
    renderMapView();
    const touchZoomRotate = { disableRotation: vi.fn() };
    const keyboard = { disableRotation: vi.fn() };

    mapMock.props.onLoad?.({ target: { touchZoomRotate, keyboard } });

    expect(touchZoomRotate.disableRotation).toHaveBeenCalledTimes(1);
    expect(keyboard.disableRotation).toHaveBeenCalledTimes(1);
  });
});
