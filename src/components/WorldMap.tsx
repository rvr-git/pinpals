import { useEffect, useMemo, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { findPlaceAtPoint, getPlaceById, getPlacesForMapType } from '../lib/places';
import type { JourneyMember, MapType, Pin, PlaceFeature } from '../types';

const APPLE_MAPS_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export type MapViewMode = 'flat' | 'globe';

interface WorldMapProps {
  mapType: MapType;
  viewMode: MapViewMode;
  pins: Pin[];
  members: JourneyMember[];
  selectedPlaceId: string | null;
  highlightOverlap?: boolean;
  onSelectPlace: (place: PlaceFeature | null) => void;
  flyToPlace: PlaceFeature | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function createPinElement(
  placePins: Pin[],
  memberById: Map<string, JourneyMember>,
  isSelected: boolean
): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'group relative flex items-center justify-center focus:outline-none cursor-pointer';
  el.style.transition = 'transform 150ms ease';

  const primaryPin = placePins[0];
  const member = memberById.get(primaryPin.user_id);
  const color = member?.color_hex ?? '#0284C7';
  const name = member?.profile.display_name ?? 'Friend';
  const avatarUrl = member?.profile.avatar_url;
  const isWishlistOnly = placePins.every((p) => p.status === 'wishlist');

  const wrapper = document.createElement('div');
  wrapper.className = 'relative flex items-center';

  const circle = document.createElement('div');
  circle.style.width = isSelected ? '40px' : '36px';
  circle.style.height = isSelected ? '40px' : '36px';
  circle.style.borderRadius = '9999px';
  circle.style.backgroundColor = color;
  circle.style.border = isWishlistOnly ? '3px dashed #7C3AED' : '3px solid #FFFFFF';
  circle.style.boxShadow = isSelected
    ? `0 0 0 4px ${color}44, 0 6px 14px rgba(15, 23, 42, 0.3)`
    : isWishlistOnly
      ? '0 0 0 2px #FFFFFF, 0 4px 10px rgba(15, 23, 42, 0.22)'
      : '0 4px 10px rgba(15, 23, 42, 0.26)';
  circle.style.opacity = isWishlistOnly ? '0.9' : '1';
  circle.style.display = 'flex';
  circle.style.alignItems = 'center';
  circle.style.justifyContent = 'center';
  circle.style.color = '#FFFFFF';
  circle.style.fontSize = '12px';
  circle.style.fontWeight = '700';
  circle.style.overflow = 'hidden';

  if (avatarUrl) {
    const img = document.createElement('img');
    img.src = avatarUrl;
    img.alt = name;
    img.className = 'w-full h-full object-cover';
    circle.appendChild(img);
  } else {
    circle.textContent = getInitials(name);
  }
  wrapper.appendChild(circle);

  // Crisp status badge (checkmark for Visited, plane for Wishlist)
  const statusBadge = document.createElement('span');
  statusBadge.style.position = 'absolute';
  statusBadge.style.bottom = '-3px';
  statusBadge.style.left = '-3px';
  statusBadge.style.width = '16px';
  statusBadge.style.height = '16px';
  statusBadge.style.borderRadius = '9999px';
  statusBadge.style.backgroundColor = isWishlistOnly ? '#7C3AED' : '#10B981';
  statusBadge.style.border = '2px solid #FFFFFF';
  statusBadge.style.color = '#FFFFFF';
  statusBadge.style.fontSize = '9px';
  statusBadge.style.fontWeight = '800';
  statusBadge.style.display = 'flex';
  statusBadge.style.alignItems = 'center';
  statusBadge.style.justifyContent = 'center';
  statusBadge.style.boxShadow = '0 1px 4px rgba(15, 23, 42, 0.28)';
  statusBadge.textContent = isWishlistOnly ? '✈' : '✓';
  wrapper.appendChild(statusBadge);

  if (placePins.length > 1) {
    const badge = document.createElement('span');
    badge.textContent = `+${placePins.length - 1}`;
    badge.style.marginLeft = '-10px';
    badge.style.padding = '2px 6px';
    badge.style.borderRadius = '9999px';
    badge.style.backgroundColor = '#0F172A';
    badge.style.color = '#FFFFFF';
    badge.style.fontSize = '11px';
    badge.style.fontWeight = '700';
    badge.style.border = '2px solid #FFFFFF';
    badge.style.boxShadow = '0 2px 6px rgba(15, 23, 42, 0.25)';
    wrapper.appendChild(badge);
  }

  el.appendChild(wrapper);
  el.title = `${primaryPin.place_name} (${placePins.length} ${placePins.length === 1 ? 'pin' : 'pins'})`;
  return el;
}

function createParkDotElement(park: PlaceFeature, isSelected: boolean): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.title = `${park.name}${park.subtitle ? ` — ${park.subtitle}` : ''}`;
  el.style.width = isSelected ? '16px' : '11px';
  el.style.height = isSelected ? '16px' : '11px';
  el.style.borderRadius = '9999px';
  el.style.backgroundColor = isSelected ? '#059669' : '#10B981';
  el.style.border = '2px solid #FFFFFF';
  el.style.boxShadow = isSelected
    ? '0 0 0 4px rgba(16, 185, 129, 0.35), 0 2px 6px rgba(0,0,0,0.25)'
    : '0 1px 4px rgba(0,0,0,0.22)';
  el.style.cursor = 'pointer';
  return el;
}

export function WorldMap({
  mapType,
  viewMode,
  pins,
  members,
  selectedPlaceId,
  highlightOverlap = false,
  onSelectPlace,
  flyToPlace,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectRef = useRef(onSelectPlace);
  const mapTypeRef = useRef(mapType);
  const selectedIdRef = useRef(selectedPlaceId);
  const viewModeRef = useRef(viewMode);
  const userInteractingRef = useRef(false);
  onSelectRef.current = onSelectPlace;
  mapTypeRef.current = mapType;
  selectedIdRef.current = selectedPlaceId;
  viewModeRef.current = viewMode;

  const memberById = useMemo(
    () => new Map(members.map((m) => [m.user_id, m])),
    [members]
  );

  const pinsByPlace = useMemo(() => {
    const grouped = new Map<string, Pin[]>();
    for (const pin of pins) {
      const list = grouped.get(pin.place_id) ?? [];
      list.push(pin);
      grouped.set(pin.place_id, list);
    }
    return grouped;
  }, [pins]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: APPLE_MAPS_STYLE_URL,
      center: [12, 24],
      zoom: 1.7,
      minZoom: 1.2,
      maxZoom: 16,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    const pauseSpin = () => {
      userInteractingRef.current = true;
    };
    const resumeTimerRef = { id: 0 as number | ReturnType<typeof setTimeout> };
    const scheduleResume = () => {
      clearTimeout(resumeTimerRef.id);
      resumeTimerRef.id = setTimeout(() => {
        userInteractingRef.current = false;
      }, 3000);
    };

    map.on('mousedown', pauseSpin);
    map.on('touchstart', pauseSpin);
    map.on('wheel', () => {
      pauseSpin();
      scheduleResume();
    });
    map.on('mouseup', scheduleResume);
    map.on('touchend', scheduleResume);

    map.on('click', (e) => {
      if (selectedIdRef.current) {
        onSelectRef.current(null);
        return;
      }
      const place = findPlaceAtPoint(e.lngLat.lng, e.lngLat.lat, mapTypeRef.current);
      if (place) {
        onSelectRef.current(place);
      }
    });

    mapRef.current = map;

    return () => {
      clearTimeout(resumeTimerRef.id);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch between Flat (Mercator) and 3D Globe projection + gentle auto-rotation
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyProjection = () => {
      map.setProjection({ type: viewMode === 'globe' ? 'globe' : 'mercator' });
      if (viewMode === 'globe' && mapTypeRef.current === 'world_countries') {
        map.easeTo({ zoom: Math.min(map.getZoom(), 1.6), duration: 700 });
      }
    };

    if (map.isStyleLoaded()) {
      applyProjection();
    } else {
      map.once('style.load', applyProjection);
    }

    if (viewMode !== 'globe') return;

    let frameId = 0;
    let lastTime = performance.now();
    const spin = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      if (
        viewModeRef.current === 'globe' &&
        !userInteractingRef.current &&
        !selectedIdRef.current &&
        map.getZoom() < 3.2
      ) {
        const center = map.getCenter();
        center.lng += (dt / 1000) * 4.5; // ~4.5 degrees/sec gentle rotation
        map.setCenter(center);
      }
      frameId = requestAnimationFrame(spin);
    };
    frameId = requestAnimationFrame(spin);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [viewMode]);

  // Re-frame camera when switching mapType
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mapType === 'us_states') {
      map.flyTo({ center: [-98.5, 39.8], zoom: 3.3, duration: 800 });
    } else if (mapType === 'national_parks') {
      map.flyTo({ center: [-98.5, 38.5], zoom: 2.5, duration: 800 });
    } else {
      map.flyTo({ center: [12, 24], zoom: 1.7, duration: 800 });
    }
  }, [mapType]);

  // Sync markers whenever pins, members, selected place, or mapType change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Update polygon heatmap shading for countries & US states
    const updateHeatmap = () => {
      const features: GeoJSON.Feature[] = [];
      if (mapType !== 'national_parks') {
        for (const [placeId, placePins] of pinsByPlace.entries()) {
          const place = getPlaceById(mapType, placeId);
          if (!place?.geometry) continue;
          const visitedCount = placePins.filter((p) => p.status === 'visited').length;
          const wishlistCount = placePins.filter((p) => p.status === 'wishlist').length;
          features.push({
            type: 'Feature',
            properties: {
              visitedCount,
              wishlistCount,
              mode: highlightOverlap ? 'overlap' : 'visited',
            },
            geometry: place.geometry,
          });
        }
      }

      const data: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features };
      const existing = map.getSource('pinpals-heatmap') as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(data);
      } else if (map.isStyleLoaded()) {
        map.addSource('pinpals-heatmap', { type: 'geojson', data });
        const firstSymbol = map.getStyle().layers?.find((l) => l.type === 'symbol')?.id;
        map.addLayer(
          {
            id: 'pinpals-heatmap-fill',
            type: 'fill',
            source: 'pinpals-heatmap',
            paint: {
              'fill-color': [
                'case',
                ['==', ['get', 'mode'], 'overlap'],
                '#7C3AED',
                '#10B981',
              ],
              'fill-opacity': [
                'case',
                ['==', ['get', 'mode'], 'overlap'],
                ['case', ['>=', ['get', 'wishlistCount'], 2], 0.3, 0],
                ['min', 0.36, ['*', ['get', 'visitedCount'], 0.14]],
              ],
            },
          },
          firstSymbol
        );
      }
    };

    if (map.isStyleLoaded()) {
      updateHeatmap();
    } else {
      map.once('load', updateHeatmap);
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // For National Parks, render clickable park dots for unpinned parks
    if (mapType === 'national_parks') {
      const allParks = getPlacesForMapType('national_parks');
      for (const park of allParks) {
        if (pinsByPlace.has(park.id)) continue;
        const dotEl = createParkDotElement(park, selectedPlaceId === park.id);
        dotEl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onSelectRef.current(park);
        });
        const marker = new maplibregl.Marker({ element: dotEl, anchor: 'center' })
          .setLngLat(park.centroid)
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    // Render friend avatar pins for pinned places
    for (const [placeId, placePins] of pinsByPlace.entries()) {
      const place = getPlaceById(mapType, placeId);
      if (!place) continue;

      const el = createPinElement(placePins, memberById, selectedPlaceId === placeId);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectRef.current(place);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(place.centroid)
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [mapType, pinsByPlace, memberById, selectedPlaceId, highlightOverlap]);

  useEffect(() => {
    if (!flyToPlace || !mapRef.current) return;
    mapRef.current.flyTo({
      center: flyToPlace.centroid,
      zoom: mapType === 'national_parks' ? 6 : 4.5,
      duration: 900,
    });
  }, [flyToPlace, mapType]);

  return <div ref={containerRef} className="w-full h-full" />;
}
