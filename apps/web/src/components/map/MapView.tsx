'use client';

import React, { useRef, forwardRef, useImperativeHandle, useEffect } from 'react';
import { Map, GeolocateControl, Marker } from 'react-map-gl/mapbox';
import type { GeolocateControl as GeolocateControlInstance } from 'mapbox-gl';
import type { MapRef } from 'react-map-gl/mapbox';
import { AnimatePresence } from 'framer-motion';
import 'mapbox-gl/dist/mapbox-gl.css';
import { LocationState, MapPin } from '@/types/map.type';
import * as S from './MapView.styels';
import ImagePin from '../image/ImagePin';
import { pretendard } from '@/theme/font';
import RegionBaseLayer from './regionBaseLayer/RegionBaseLayer';
import RegionPhotoLayer from './regionPhotoLayer/RegionPhotoLayer';
import { useRegionPhotos } from './regionPhotoLayer/useRegionPhotos';

interface MapViewProps {
  locationState: LocationState;
  pins: MapPin[];
  onPinClick: (pin: MapPin) => void;
  onViewStateChange?: (viewState: LocationState) => void;
}

export interface MapViewHandle {
  goToCurrentLocation: () => void;
  flyTo: (options: { longitude: number; latitude: number; zoom: number }) => void;
}

const FLY_TO_DURATION = 1000;

const MapView = forwardRef<MapViewHandle, MapViewProps>(
  ({ locationState, pins, onPinClick, onViewStateChange }, ref) => {
    const geolocateControlRef = useRef<GeolocateControlInstance>(null);
    const mapRef = useRef<MapRef>(null);
    const isProgrammaticMoveRef = useRef(false);

    useImperativeHandle(
      ref,
      () => ({
        goToCurrentLocation: () => {
          if (geolocateControlRef.current) {
            geolocateControlRef.current.trigger();
          }
        },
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

    const { regionPhotos, pinPhotos, handleRegionClick } = useRegionPhotos(
      pins,
      onPinClick,
    );

    useEffect(() => {
      if (locationState && mapRef.current) {
        isProgrammaticMoveRef.current = true;
        mapRef.current.flyTo({
          center: [locationState.longitude, locationState.latitude],
          zoom: locationState.zoom,
          duration: FLY_TO_DURATION,
        });
      }
    }, [locationState]);

    return (
      <S.Wrapper>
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
          // 지구본 투영이면 영역(SVG)이 경계와 어긋나므로 평면 지도로 고정
          projection="mercator"
          onClick={handleRegionClick}
          onMove={(evt) => {
            if (!isProgrammaticMoveRef.current && onViewStateChange) {
              onViewStateChange({
                latitude: evt.viewState.latitude,
                longitude: evt.viewState.longitude,
                zoom: evt.viewState.zoom,
              });
            }
          }}
          onMoveEnd={() => {
            isProgrammaticMoveRef.current = false;
          }}
          mapStyle="mapbox://styles/lokit1220/cmlw1c5hh004w01sqblp751wd"
          // 바탕 지도 지명을 앱 폰트(Pretendard)로 그린다
          localFontFamily={pretendard.style.fontFamily}
        >
          <GeolocateControl
            ref={geolocateControlRef}
            positionOptions={{ enableHighAccuracy: true }}
            trackUserLocation={true}
            showUserLocation={true}
            position="bottom-right"
            style={{ display: 'none' }}
          />
          <RegionBaseLayer />
          <RegionPhotoLayer regions={regionPhotos} />
          <AnimatePresence mode="sync">
            {pinPhotos.map((pin) => (
              <Marker
                key={pin.isCluster ? pin.clusterId : pin.id}
                latitude={pin.latitude}
                longitude={pin.longitude}
                anchor="bottom"
              >
                <ImagePin
                  imageUrl={pin.imageUrl}
                  imageCount={pin.imageCount}
                  onClick={() => onPinClick(pin)}
                />
              </Marker>
            ))}
          </AnimatePresence>
        </Map>
      </S.Wrapper>
    );
  },
);

// 디버깅을 위한 용도
MapView.displayName = 'MapView';

export default React.memo(MapView);
