'use client'

import { useEffect } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { TripRoute } from '@/types/trip'

// Minimal circular dot marker — clean on grey tiles
function dotMarker(color: string, size = 14) {
  const half = size / 2
  return L.divIcon({
    className: '',
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:2.5px solid #fff;
      box-shadow:0 2px 8px rgba(0,0,0,0.25)
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half - 4],
  })
}

// Fit the map to the route polyline with a sensible max zoom
function FitBounds({ polyline }: { polyline: [number, number][] }) {
  const map = useMap()
  useEffect(() => {
    if (polyline.length < 2) return
    // Build bounds only from the polyline so stray origin/dest coords don't
    // blow out the zoom level unexpectedly.
    const bounds = L.latLngBounds(polyline)
    map.fitBounds(bounds, { padding: [56, 56], maxZoom: 12, animate: false })
  }, [map, polyline])
  return null
}

interface MapViewProps {
  route: TripRoute | null
}

export default function MapView({ route }: MapViewProps) {
  return (
    <div className="h-full w-full">
      <MapContainer
        center={[20, 20]}
        zoom={3}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}
      >
        {/*
          CartoDB Positron — the same light-grey minimal tile set used by
          Airbnb and many Uber-style maps. No API key needed.
          Shows major city names and arterial roads; suppresses visual noise.
        */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={19}
        />

        {/* Zoom control — bottom-right keeps it away from the stat pills */}
        <ZoomControl position="bottomright" />

        {route && (
          <>
            <FitBounds polyline={route.polyline} />

            {/* Route line — deep blue stands out on grey tiles */}
            <Polyline
              positions={route.polyline}
              color="#1D4ED8"
              weight={4}
              opacity={0.9}
            />

            {/* Origin — green dot */}
            <Marker position={route.origin_coords} icon={dotMarker('#16A34A', 14)}>
              <Popup className="text-sm font-medium">Start</Popup>
            </Marker>

            {/* Destination — coral/red dot */}
            <Marker position={route.destination_coords} icon={dotMarker('#EF4444', 14)}>
              <Popup className="text-sm font-medium">Destination</Popup>
            </Marker>
          </>
        )}
      </MapContainer>
    </div>
  )
}
