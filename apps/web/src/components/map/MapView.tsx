'use client';

import React, {
  useRef,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { Map } from 'react-map-gl/mapbox';
import type { MapRef } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { LocationState, MapRegion } from '@/types/map.type';
import * as S from './MapView.styels';
import { pretendard } from '@/theme/font';
import RegionBaseLayer from './regionBaseLayer/RegionBaseLayer';
import RegionPhotoLayer from './regionPhotoLayer/RegionPhotoLayer';
import { useRegionPhotos } from './regionPhotoLayer/useRegionPhotos';

interface MapViewProps {
  locationState: LocationState;
  regions: MapRegion[];
  onRegionClick: (region: MapRegion) => void;
  onViewStateChange?: (viewState: LocationState) => void;
  /** 지도 이동이 끝났을 때 (디바운스 중인 뷰 상태를 바로 반영하는 용도) */
  onMoveEnd?: () => void;
}

export interface MapViewHandle {
  flyTo: (options: { longitude: number; latitude: number; zoom: number }) => void;
}

const FLY_TO_DURATION = 1000;

const isSameView = (a: LocationState, b: LocationState) =>
  a.latitude === b.latitude && a.longitude === b.longitude && a.zoom === b.zoom;

const MapView = forwardRef<MapViewHandle, MapViewProps>(
  ({ locationState, regions, onRegionClick, onViewStateChange, onMoveEnd }, ref) => {
    const mapRef = useRef<MapRef>(null);
    const isProgrammaticMoveRef = useRef(false);
    // 지도가 지금 있는(또는 flyTo 로 가고 있는) 위치
    // 사용자가 움직인 위치가 디바운스를 거쳐 locationState 로 되돌아왔을 때 다시 flyTo 하지 않기 위함
    // (flyTo 는 진행 중인 사용자 제스처를 멈추므로, 같은 위치로 flyTo 하면 핀치·드래그가 끊김)
    const currentViewRef = useRef<LocationState>(locationState);
    const [isBaseReady, setIsBaseReady] = useState(false);
    const handleBaseReady = useCallback(() => setIsBaseReady(true), []);

    useImperativeHandle(
      ref,
      () => ({
        flyTo: (options) => {
          if (mapRef.current) {
            isProgrammaticMoveRef.current = true;
            mapRef.current.flyTo({
              center: [options.longitude, options.latitude],
              zoom: options.zoom,
              duration: FLY_TO_DURATION,
            });
          }
        },
      }),
      [],
    );

    const { regionPhotos, handleRegionClick } = useRegionPhotos(regions, onRegionClick);

    useEffect(() => {
      if (locationState && mapRef.current) {
        if (isSameView(locationState, currentViewRef.current)) return;
        currentViewRef.current = locationState;
        isProgrammaticMoveRef.current = true;
        mapRef.current.flyTo({
          center: [locationState.longitude, locationState.latitude],
          zoom: locationState.zoom,
          duration: FLY_TO_DURATION,
        });
      }
    }, [locationState]);

    return (
      <S.Wrapper data-base-ready={isBaseReady}>
        <Map
          ref={mapRef}
          mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
          initialViewState={{
            latitude: locationState.latitude,
            longitude: locationState.longitude,
            zoom: locationState.zoom,
          }}
          maxBounds={[
            [123, 20],
            [133, 43],
          ]}
          maxPitch={0}
          // 확대하다가 각도가 돌아가지 않도록 회전 조작을 모두 막는다
          dragRotate={false}
          pitchWithRotate={false}
          touchPitch={false}
          onLoad={(evt) => {
            // 핀치는 확대·회전을 함께 처리하므로 확대만 남기고 회전을 끈다
            evt.target.touchZoomRotate.disableRotation();
            evt.target.keyboard.disableRotation();
          }}
          // 지구본 투영이면 영역(SVG)이 경계와 어긋나므로 평면 지도로 고정
          projection="mercator"
          onClick={handleRegionClick}
          onMove={(evt) => {
            if (!isProgrammaticMoveRef.current && onViewStateChange) {
              const view = {
                latitude: evt.viewState.latitude,
                longitude: evt.viewState.longitude,
                zoom: evt.viewState.zoom,
              };
              currentViewRef.current = view;
              onViewStateChange(view);
            }
          }}
          onMoveEnd={() => {
            isProgrammaticMoveRef.current = false;
            onMoveEnd?.();
          }}
          mapStyle="mapbox://styles/lokit1220/cmlw1c5hh004w01sqblp751wd"
          // 바탕 지도 지명을 앱 폰트(Pretendard)로 그린다
          localFontFamily={pretendard.style.fontFamily}
        >
          <RegionBaseLayer
            onReady={handleBaseReady}
            hiddenLabelCodes={regionPhotos.map(({ region }) => region.code)}
          />
          <RegionPhotoLayer regions={regionPhotos} />
        </Map>
      </S.Wrapper>
    );
  },
);

// 디버깅을 위한 용도
MapView.displayName = 'MapView';

export default React.memo(MapView);
