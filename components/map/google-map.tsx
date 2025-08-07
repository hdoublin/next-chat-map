'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AdvancedMarker, APIProvider, InfoWindow, Map } from '@vis.gl/react-google-maps';
import { Badge } from '@/components/ui/badge';
import { Users, MessageCircle } from 'lucide-react';
import { CompactChatMarker } from './chat-marker';
import { Author } from '@/types';

export interface MapMarker {
  id: string;
  author: Author;
  position: { lat: number; lng: number };
  title: string;
  image?: string;
  avatar?: string;
  lastMessage?: string;
  createdAt: string;
}

interface GoogleMapProps {
  center: { lat: number; lng: number };
  markers: MapMarker[];
  onMarkerClick: (markerId: string) => void;
  zoom?: number;
}

export const GoogleMap: React.FC<GoogleMapProps> = ({
  center,
  markers,
  onMarkerClick,
  zoom = 12,
}) => {

  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const selectedMarkerData = useMemo(
    () => markers.find((m) => m.id === selectedMarker),
    [markers, selectedMarker]
  );

  const handleMarkerClick = (markerId: string) => {
    setSelectedMarker(markerId);
    onMarkerClick(markerId);
  };

  return (
    <APIProvider apiKey={googleMapsApiKey}>
      <div className="h-full relative">
        <Map
          defaultCenter={center}
          defaultZoom={zoom}
          mapId="187ed19950a28e8c"
          id="main-map"
          disableDefaultUI={true}
          // streetViewControl={false}
          // fullscreenControl={false}
          // mapTypeControl={false}
          className="w-full h-full"
          styles={[
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }],
            },
          ]}
        >
          {markers.map((marker) => (
            <AdvancedMarker
              key={marker.id}
              position={marker.position}
              title={marker.title}
              onClick={() => handleMarkerClick(marker.id)}
            >
              <CompactChatMarker
                message={marker}
                onClick={() => handleMarkerClick(marker.id)}
              />
            </AdvancedMarker>
          ))}
        </Map>
      </div>
    </APIProvider>
  );
};
