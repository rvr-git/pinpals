export type PinStatus = 'visited' | 'wishlist';
export type MapType = 'world_countries' | 'us_states' | 'national_parks';

export interface Profile {
  id: string;
  display_name: string;
  avatar_url?: string | null;
}

export interface Journey {
  id: string;
  name: string;
  map_type: MapType;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface JourneyMember {
  journey_id: string;
  user_id: string;
  color_hex: string;
  profile: Profile;
}

export interface Pin {
  id: string;
  journey_id: string;
  user_id: string;
  place_id: string;
  place_name: string;
  status: PinStatus;
  year?: number | null;
  cities: string[];
  note?: string | null;
  lat?: number | null;
  lng?: number | null;
  created_at: string;
}

export interface PlaceFeature {
  id: string;
  name: string;
  subtitle?: string;
  centroid: [number, number]; // [lng, lat]
  bbox?: [number, number, number, number];
  geometry?: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}
