import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import usAtlas from 'us-atlas/states-10m.json';
import { NATIONAL_PARKS } from './nationalParks';
import type { MapType, PlaceFeature } from '../types';

interface GeoProperties {
  name?: string;
}

const CUSTOM_COUNTRY_CENTROIDS: Record<string, [number, number]> = {
  'United States of America': [-98.5, 39.8],
  Russia: [95.0, 62.0],
  Canada: [-106.3, 56.1],
  France: [2.2, 46.6],
  Norway: [8.5, 61.5],
  Indonesia: [117.0, -2.5],
  Japan: [138.2, 36.2],
  'New Zealand': [172.8, -41.5],
  Chile: [-71.5, -35.7],
  'United Kingdom': [-2.5, 54.0],
};

const CUSTOM_STATE_CENTROIDS: Record<string, [number, number]> = {
  Alaska: [-152.0, 64.0],
  Hawaii: [-155.5, 19.9],
  Michigan: [-84.6, 44.3],
  Florida: [-81.5, 28.0],
  California: [-119.4, 36.7],
};

function computeRingBboxAndCentroid(ring: number[][]): {
  bbox: [number, number, number, number];
  centroid: [number, number];
  area: number;
} {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  let sumLng = 0;
  let sumLat = 0;

  for (const [lng, lat] of ring) {
    if (lng < minLng) minLng = lng;
    if (lat < minLat) minLat = lat;
    if (lng > maxLng) maxLng = lng;
    if (lat > maxLat) maxLat = lat;
    sumLng += lng;
    sumLat += lat;
  }

  const len = ring.length || 1;
  return {
    bbox: [minLng, minLat, maxLng, maxLat],
    centroid: [sumLng / len, sumLat / len],
    area: Math.abs((maxLng - minLng) * (maxLat - minLat)),
  };
}

function parsePolygons(
  topologyRaw: unknown,
  objectKey: string,
  idPrefix: string,
  customCentroids: Record<string, [number, number]>
): PlaceFeature[] {
  const topology = topologyRaw as Topology<Record<string, GeometryCollection<GeoProperties>>>;
  const geo = feature(topology, topology.objects[objectKey]);

  const list: PlaceFeature[] = [];
  for (const f of geo.features) {
    const name = f.properties?.name;
    const rawId = String(f.id ?? name ?? '');
    if (!name || !rawId || !f.geometry) continue;
    if (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon') continue;

    let bestCentroid: [number, number] = [0, 0];
    let bestArea = -1;
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;

    const polygons =
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;

    for (const poly of polygons) {
      const outer = poly[0];
      if (!outer || outer.length === 0) continue;
      const { bbox, centroid, area } = computeRingBboxAndCentroid(outer);
      if (bbox[0] < minLng) minLng = bbox[0];
      if (bbox[1] < minLat) minLat = bbox[1];
      if (bbox[2] > maxLng) maxLng = bbox[2];
      if (bbox[3] > maxLat) maxLat = bbox[3];
      if (area > bestArea) {
        bestArea = area;
        bestCentroid = centroid;
      }
    }

    list.push({
      id: idPrefix ? `${idPrefix}${rawId}` : rawId,
      name,
      centroid: customCentroids[name] ?? bestCentroid,
      bbox: [minLng, minLat, maxLng, maxLat],
      geometry: f.geometry,
    });
  }

  return list.sort((a, b) => a.name.localeCompare(b.name));
}

const COUNTRIES = parsePolygons(worldAtlas, 'countries', '', CUSTOM_COUNTRY_CENTROIDS);
const US_STATES = parsePolygons(usAtlas, 'states', 'us-', CUSTOM_STATE_CENTROIDS);

const PLACE_MAPS: Record<MapType, Map<string, PlaceFeature>> = {
  world_countries: new Map(COUNTRIES.map((c) => [c.id, c])),
  us_states: new Map(US_STATES.map((s) => [s.id, s])),
  national_parks: new Map(NATIONAL_PARKS.map((p) => [p.id, p])),
};

export function getPlacesForMapType(mapType: MapType): PlaceFeature[] {
  if (mapType === 'us_states') return US_STATES;
  if (mapType === 'national_parks') return NATIONAL_PARKS;
  return COUNTRIES;
}

export function getPlaceById(mapType: MapType, id: string): PlaceFeature | undefined {
  return PLACE_MAPS[mapType].get(id);
}

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, coordinates: number[][][]): boolean {
  if (!coordinates.length || !pointInRing(lng, lat, coordinates[0])) return false;
  for (let i = 1; i < coordinates.length; i++) {
    if (pointInRing(lng, lat, coordinates[i])) return false;
  }
  return true;
}

export function findPlaceAtPoint(
  lng: number,
  lat: number,
  mapType: MapType
): PlaceFeature | null {
  if (mapType === 'national_parks') return null;

  const list = getPlacesForMapType(mapType);
  for (const place of list) {
    if (!place.bbox || !place.geometry) continue;
    const [minLng, minLat, maxLng, maxLat] = place.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) continue;

    if (place.geometry.type === 'Polygon') {
      if (pointInPolygon(lng, lat, place.geometry.coordinates)) return place;
    } else {
      for (const poly of place.geometry.coordinates) {
        if (pointInPolygon(lng, lat, poly)) return place;
      }
    }
  }
  return null;
}
