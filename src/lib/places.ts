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

const COUNTRIES_BASE = parsePolygons(worldAtlas, 'countries', '', CUSTOM_COUNTRY_CENTROIDS);

// Microstates & small island nations omitted from 110m Natural Earth polygons
const EXTRA_COUNTRIES: PlaceFeature[] = [
  { id: '020', name: 'Andorra', centroid: [1.5218, 42.5063] },
  { id: '028', name: 'Antigua and Barbuda', centroid: [-61.7964, 17.0608] },
  { id: '533', name: 'Aruba', centroid: [-69.9683, 12.5211] },
  { id: '048', name: 'Bahrain', centroid: [50.5577, 26.0667] },
  { id: '052', name: 'Barbados', centroid: [-59.5432, 13.1939] },
  { id: '060', name: 'Bermuda', centroid: [-64.7505, 32.3078] },
  { id: '092', name: 'British Virgin Islands', centroid: [-64.6231, 18.4207] },
  { id: '132', name: 'Cabo Verde', centroid: [-23.6052, 15.1201] },
  { id: '136', name: 'Cayman Islands', centroid: [-81.2546, 19.3133] },
  { id: '174', name: 'Comoros', centroid: [43.3333, -11.6455] },
  { id: '531', name: 'Curaçao', centroid: [-68.99, 12.1696] },
  { id: '212', name: 'Dominica', centroid: [-61.371, 15.415] },
  { id: '292', name: 'Gibraltar', centroid: [-5.3536, 36.1408] },
  { id: '308', name: 'Grenada', centroid: [-61.679, 12.1165] },
  { id: '344', name: 'Hong Kong', centroid: [114.1694, 22.3193] },
  { id: '296', name: 'Kiribati', centroid: [-157.363, 1.8709] },
  { id: '438', name: 'Liechtenstein', centroid: [9.5554, 47.166] },
  { id: '446', name: 'Macao', centroid: [113.5439, 22.1987] },
  { id: '462', name: 'Maldives', centroid: [73.2207, 3.2028] },
  { id: '470', name: 'Malta', centroid: [14.3754, 35.9375] },
  { id: '584', name: 'Marshall Islands', centroid: [171.1845, 7.1315] },
  { id: '480', name: 'Mauritius', centroid: [57.5522, -20.3484] },
  { id: '583', name: 'Micronesia', centroid: [150.5508, 7.4256] },
  { id: '492', name: 'Monaco', centroid: [7.4246, 43.7384] },
  { id: '520', name: 'Nauru', centroid: [166.9315, -0.5228] },
  { id: '585', name: 'Palau', centroid: [134.5825, 7.515] },
  { id: '659', name: 'Saint Kitts and Nevis', centroid: [-62.783, 17.3578] },
  { id: '662', name: 'Saint Lucia', centroid: [-60.9789, 13.9094] },
  { id: '670', name: 'Saint Vincent and the Grenadines', centroid: [-61.2872, 13.2528] },
  { id: '882', name: 'Samoa', centroid: [-172.1046, -13.759] },
  { id: '674', name: 'San Marino', centroid: [12.4578, 43.9424] },
  { id: '678', name: 'São Tomé and Príncipe', centroid: [6.6131, 0.1864] },
  { id: '690', name: 'Seychelles', centroid: [55.492, -4.6796] },
  { id: '702', name: 'Singapore', centroid: [103.8198, 1.3521] },
  { id: '776', name: 'Tonga', centroid: [-175.1982, -21.179] },
  { id: '798', name: 'Tuvalu', centroid: [177.6493, -7.1095] },
  { id: '850', name: 'U.S. Virgin Islands', centroid: [-64.8963, 18.3358] },
  { id: '336', name: 'Vatican City', centroid: [12.4534, 41.9029] },
];

const BASE_COUNTRY_NAMES = new Set(COUNTRIES_BASE.map((c) => c.name.toLowerCase()));
const COUNTRIES: PlaceFeature[] = [
  ...COUNTRIES_BASE,
  ...EXTRA_COUNTRIES.filter((c) => !BASE_COUNTRY_NAMES.has(c.name.toLowerCase())),
].sort((a, b) => a.name.localeCompare(b.name));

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

  // Check point-in-polygon first for full-geometry countries/states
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

  // Fallback proximity check for microstates & small islands (no 110m polygon)
  if (mapType === 'world_countries') {
    let closest: PlaceFeature | null = null;
    let bestDist = 0.65;
    for (const place of EXTRA_COUNTRIES) {
      const d = Math.hypot(lng - place.centroid[0], lat - place.centroid[1]);
      if (d < bestDist) {
        bestDist = d;
        closest = place;
      }
    }
    if (closest) return closest;
  }

  return null;
}
