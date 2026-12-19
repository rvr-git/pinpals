import type { Journey, JourneyMember, Pin, PinComment, PinReaction, Profile } from '../types';

export const FRIEND_PALETTE = [
  '#E11D48',
  '#0284C7',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#059669',
  '#DB2777',
  '#4F46E5',
];

export const DEMO_USER: Profile = {
  id: 'demo-user-you',
  display_name: 'You',
  avatar_url: null,
};

const DEMO_FRIENDS: Profile[] = [
  DEMO_USER,
  { id: 'demo-maya', display_name: 'Maya Lin', avatar_url: null },
  { id: 'demo-leo', display_name: 'Leo Rivera', avatar_url: null },
  { id: 'demo-sam', display_name: 'Sam Patel', avatar_url: null },
];

export const INITIAL_DEMO_JOURNEYS: Journey[] = [
  {
    id: 'journey-euro-asia',
    name: 'Euro & Asia Crew',
    map_type: 'world_countries',
    invite_code: 'euroasia',
    created_by: DEMO_USER.id,
    created_at: new Date().toISOString(),
  },
  {
    id: 'journey-us-states',
    name: '50 States Challenge',
    map_type: 'us_states',
    invite_code: 'states50',
    created_by: DEMO_USER.id,
    created_at: new Date().toISOString(),
  },
  {
    id: 'journey-parks',
    name: 'National Parks',
    map_type: 'national_parks',
    invite_code: 'parks26',
    created_by: 'demo-maya',
    created_at: new Date().toISOString(),
  },
];

export const INITIAL_DEMO_MEMBERS: JourneyMember[] = [
  { journey_id: 'journey-euro-asia', user_id: DEMO_USER.id, color_hex: FRIEND_PALETTE[1], profile: DEMO_FRIENDS[0] },
  { journey_id: 'journey-euro-asia', user_id: 'demo-maya', color_hex: FRIEND_PALETTE[0], profile: DEMO_FRIENDS[1] },
  { journey_id: 'journey-euro-asia', user_id: 'demo-leo', color_hex: FRIEND_PALETTE[2], profile: DEMO_FRIENDS[2] },
  { journey_id: 'journey-euro-asia', user_id: 'demo-sam', color_hex: FRIEND_PALETTE[4], profile: DEMO_FRIENDS[3] },

  { journey_id: 'journey-us-states', user_id: DEMO_USER.id, color_hex: FRIEND_PALETTE[1], profile: DEMO_FRIENDS[0] },
  { journey_id: 'journey-us-states', user_id: 'demo-maya', color_hex: FRIEND_PALETTE[0], profile: DEMO_FRIENDS[1] },
  { journey_id: 'journey-us-states', user_id: 'demo-leo', color_hex: FRIEND_PALETTE[2], profile: DEMO_FRIENDS[2] },

  { journey_id: 'journey-parks', user_id: DEMO_USER.id, color_hex: FRIEND_PALETTE[1], profile: DEMO_FRIENDS[0] },
  { journey_id: 'journey-parks', user_id: 'demo-maya', color_hex: FRIEND_PALETTE[0], profile: DEMO_FRIENDS[1] },
  { journey_id: 'journey-parks', user_id: 'demo-sam', color_hex: FRIEND_PALETTE[4], profile: DEMO_FRIENDS[3] },
];

export const INITIAL_DEMO_PINS: Pin[] = [
  {
    id: 'pin-1',
    journey_id: 'journey-euro-asia',
    user_id: 'demo-maya',
    place_id: '392',
    place_name: 'Japan',
    status: 'visited',
    year: 2024,
    cities: ['Tokyo', 'Kyoto', 'Osaka'],
    note: 'Cherry blossom season in Kyoto was unforgettable.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-2',
    journey_id: 'journey-euro-asia',
    user_id: 'demo-leo',
    place_id: '392',
    place_name: 'Japan',
    status: 'wishlist',
    year: null,
    cities: ['Sapporo', 'Tokyo'],
    note: 'Want to ski in Hokkaido next winter!',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-3',
    journey_id: 'journey-euro-asia',
    user_id: DEMO_USER.id,
    place_id: '380',
    place_name: 'Italy',
    status: 'visited',
    year: 2023,
    cities: ['Rome', 'Florence'],
    note: 'Espresso and gelato every afternoon.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-4',
    journey_id: 'journey-euro-asia',
    user_id: 'demo-sam',
    place_id: '352',
    place_name: 'Iceland',
    status: 'wishlist',
    year: null,
    cities: ['Reykjavik'],
    note: 'Ring Road campervan + Northern Lights.',
    created_at: new Date().toISOString(),
  },
  // US States pins
  {
    id: 'pin-us-1',
    journey_id: 'journey-us-states',
    user_id: DEMO_USER.id,
    place_id: 'us-06',
    place_name: 'California',
    status: 'visited',
    year: 2024,
    cities: ['San Francisco', 'Big Sur'],
    note: 'Highway 1 coastal drive.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-us-2',
    journey_id: 'journey-us-states',
    user_id: 'demo-maya',
    place_id: 'us-49',
    place_name: 'Utah',
    status: 'visited',
    year: 2025,
    cities: ['Moab', 'Springdale'],
    note: 'Mighty 5 road trip!',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-us-3',
    journey_id: 'journey-us-states',
    user_id: 'demo-leo',
    place_id: 'us-02',
    place_name: 'Alaska',
    status: 'wishlist',
    year: null,
    cities: ['Anchorage', 'Seward'],
    note: 'Summer glacier cruise.',
    created_at: new Date().toISOString(),
  },
  // National Parks pins
  {
    id: 'pin-np-1',
    journey_id: 'journey-parks',
    user_id: 'demo-maya',
    place_id: 'np-yose',
    place_name: 'Yosemite National Park',
    status: 'visited',
    year: 2024,
    cities: ['Yosemite Valley', 'Tuolumne Meadows'],
    note: 'Mist Trail up to Nevada Fall.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-np-2',
    journey_id: 'journey-parks',
    user_id: DEMO_USER.id,
    place_id: 'np-zion',
    place_name: 'Zion National Park',
    status: 'visited',
    year: 2023,
    cities: ['The Narrows'],
    note: 'Hiked The Narrows at sunrise.',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pin-np-3',
    journey_id: 'journey-parks',
    user_id: 'demo-sam',
    place_id: 'np-banff',
    place_name: 'Banff National Park',
    status: 'wishlist',
    year: 2026,
    cities: ['Lake Louise', 'Moraine Lake'],
    note: 'Turquoise lakes in July.',
    created_at: new Date().toISOString(),
  },
];

export const INITIAL_DEMO_COMMENTS: PinComment[] = [
  {
    id: 'cmt-1',
    pin_id: 'pin-1',
    user_id: 'demo-leo',
    body: 'Send me your Kyoto ramen spots!',
    created_at: new Date().toISOString(),
  },
];

export const INITIAL_DEMO_REACTIONS: PinReaction[] = [
  {
    id: 'rx-1',
    pin_id: 'pin-1',
    user_id: 'demo-leo',
    reaction: '+1',
    created_at: new Date().toISOString(),
  },
  {
    id: 'rx-2',
    pin_id: 'pin-1',
    user_id: 'demo-sam',
    reaction: '🔥',
    created_at: new Date().toISOString(),
  },
];
