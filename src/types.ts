export type PinStatus = 'visited' | 'wishlist';
export type MapType = 'world_countries' | 'us_states' | 'national_parks';
export type ReactionType = '+1' | '🔥' | '✈️' | '😍';

export interface PinComment {
  id: string;
  pin_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export interface PinReaction {
  id: string;
  pin_id: string;
  user_id: string;
  reaction: ReactionType;
  created_at: string;
}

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
