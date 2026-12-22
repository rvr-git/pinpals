import { supabase, isSupabaseConfigured } from './supabase';
import {
  DEMO_USER,
  FRIEND_PALETTE,
  INITIAL_DEMO_COMMENTS,
  INITIAL_DEMO_JOURNEYS,
  INITIAL_DEMO_MEMBERS,
  INITIAL_DEMO_PINS,
  INITIAL_DEMO_REACTIONS,
} from './demoData';
import type {
  Journey,
  JourneyMember,
  MapType,
  Pin,
  PinComment,
  PinReaction,
  PinStatus,
  Profile,
  ReactionType,
} from '../types';

const STORAGE_KEY = 'pinpals_demo_state_v3';

interface DemoState {
  journeys: Journey[];
  members: JourneyMember[];
  pins: Pin[];
  comments: PinComment[];
  reactions: PinReaction[];
}

function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoState;
  } catch {
    // Ignore storage read errors
  }
  const initial: DemoState = {
    journeys: INITIAL_DEMO_JOURNEYS,
    members: INITIAL_DEMO_MEMBERS,
    pins: INITIAL_DEMO_PINS,
    comments: INITIAL_DEMO_COMMENTS,
    reactions: INITIAL_DEMO_REACTIONS,
  };
  saveDemoState(initial);
  return initial;
}

function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export async function signInWithGoogle(): Promise<void> {
  if (!supabase) return;
  const params = new URLSearchParams(window.location.search);
  const joinCode = params.get('join');
  if (joinCode) {
    try {
      sessionStorage.setItem('pinpals_pending_join', joinCode);
    } catch {
      // Ignore storage errors
    }
  }
  const redirectTo = window.location.origin + window.location.pathname + window.location.search;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured || !supabase) return DEMO_USER;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .eq('id', userData.user.id)
    .single();

  if (profile) return profile as Profile;

  return {
    id: userData.user.id,
    display_name:
      (userData.user.user_metadata?.full_name as string | undefined) ||
      (userData.user.user_metadata?.name as string | undefined) ||
      'Traveler',
    avatar_url: (userData.user.user_metadata?.avatar_url as string | undefined) ?? null,
  };
}

export async function fetchJourneys(): Promise<Journey[]> {
  if (!isSupabaseConfigured || !supabase) {
    return loadDemoState().journeys;
  }
  await supabase.rpc('claim_preloaded_memberships');
  const { data, error } = await supabase
    .from('journeys')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Journey[];
}

async function syncUserPinsToJourney(
  targetJourneyId: string,
  mapType: MapType,
  userId: string
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const matchingJourneyIds = new Set(
      state.journeys.filter((j) => j.map_type === mapType).map((j) => j.id)
    );
    const myExisting = state.pins.filter(
      (p) => p.user_id === userId && matchingJourneyIds.has(p.journey_id)
    );
    const seen = new Set(
      state.pins
        .filter((p) => p.journey_id === targetJourneyId && p.user_id === userId)
        .map((p) => p.place_id)
    );
    for (const pin of myExisting) {
      if (seen.has(pin.place_id)) continue;
      seen.add(pin.place_id);
      state.pins.push({
        ...pin,
        id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        journey_id: targetJourneyId,
      });
    }
    saveDemoState(state);
    return;
  }

  const { data: userJourneys } = await supabase
    .from('journeys')
    .select('id')
    .eq('map_type', mapType);

  const journeyIds = (userJourneys ?? []).map((j) => j.id as string);
  if (journeyIds.length === 0) return;

  const { data: existingPins } = await supabase
    .from('pins')
    .select('place_id, place_name, status, year, cities, note, lat, lng')
    .eq('user_id', userId)
    .in('journey_id', journeyIds);

  if (!existingPins || existingPins.length === 0) return;

  const uniqueByPlace = new Map<string, (typeof existingPins)[number]>();
  for (const p of existingPins) {
    if (!uniqueByPlace.has(p.place_id)) uniqueByPlace.set(p.place_id, p);
  }

  const rows = Array.from(uniqueByPlace.values()).map((p) => ({
    journey_id: targetJourneyId,
    user_id: userId,
    place_id: p.place_id,
    place_name: p.place_name,
    status: p.status,
    year: p.year,
    cities: p.cities ?? [],
    note: p.note,
    lat: p.lat,
    lng: p.lng,
  }));

  await supabase.from('pins').upsert(rows, {
    onConflict: 'journey_id,user_id,place_id',
    ignoreDuplicates: true,
  });
}

export async function createJourney(
  name: string,
  mapType: MapType,
  userId: string
): Promise<Journey> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Journey name is required');

  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const newJourney: Journey = {
      id: `journey-${Date.now()}`,
      name: trimmed,
      map_type: mapType,
      invite_code: Math.random().toString(36).slice(2, 8),
      created_by: userId,
      created_at: new Date().toISOString(),
    };
    state.journeys.push(newJourney);
    state.members.push({
      journey_id: newJourney.id,
      user_id: userId,
      color_hex: FRIEND_PALETTE[1],
      profile: DEMO_USER,
    });
    saveDemoState(state);
    await syncUserPinsToJourney(newJourney.id, mapType, userId);
    return newJourney;
  }

  const { data: journey, error } = await supabase
    .from('journeys')
    .insert({ name: trimmed, created_by: userId, map_type: mapType })
    .select()
    .single();
  if (error) throw error;

  const { error: memberError } = await supabase
    .from('journey_members')
    .insert({ journey_id: journey.id, user_id: userId, color_hex: FRIEND_PALETTE[1] });
  if (memberError) throw memberError;

  await syncUserPinsToJourney(journey.id, mapType, userId);
  return journey as Journey;
}

export async function joinJourneyByCode(code: string, userId: string): Promise<string> {
  const cleanCode = code.trim().toLowerCase();
  if (!cleanCode) throw new Error('Invite code is required');

  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const found = state.journeys.find((j) => j.invite_code.toLowerCase() === cleanCode);
    if (!found) throw new Error('Invite code not found');
    const exists = state.members.some((m) => m.journey_id === found.id && m.user_id === userId);
    if (!exists) {
      const count = state.members.filter((m) => m.journey_id === found.id).length;
      state.members.push({
        journey_id: found.id,
        user_id: userId,
        color_hex: FRIEND_PALETTE[count % FRIEND_PALETTE.length],
        profile: DEMO_USER,
      });
      saveDemoState(state);
    }
    await syncUserPinsToJourney(found.id, found.map_type, userId);
    return found.id;
  }

  const { data, error } = await supabase.rpc('join_journey_by_code', { code: cleanCode });
  if (error) throw error;
  const joinedId = data as string;
  const { data: joinedJourney } = await supabase
    .from('journeys')
    .select('map_type')
    .eq('id', joinedId)
    .single();
  if (joinedJourney?.map_type) {
    await syncUserPinsToJourney(joinedId, joinedJourney.map_type as MapType, userId);
  }
  return joinedId;
}

export async function fetchJourneyMembers(journeyId: string): Promise<JourneyMember[]> {
  if (!isSupabaseConfigured || !supabase) {
    return loadDemoState().members.filter((m) => m.journey_id === journeyId);
  }
  const { data, error } = await supabase
    .from('journey_members')
    .select('journey_id, user_id, color_hex, profile:profiles(id, display_name, avatar_url)')
    .eq('journey_id', journeyId);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    journey_id: row.journey_id,
    user_id: row.user_id,
    color_hex: row.color_hex,
    profile: Array.isArray(row.profile) ? row.profile[0] : row.profile,
  })) as JourneyMember[];
}

export async function fetchPins(journeyId: string): Promise<Pin[]> {
  if (!isSupabaseConfigured || !supabase) {
    return loadDemoState().pins.filter((p) => p.journey_id === journeyId);
  }
  await supabase.rpc('claim_preloaded_pins', { target_journey_id: journeyId });
  const { data, error } = await supabase
    .from('pins')
    .select('*')
    .eq('journey_id', journeyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Pin[];
}

export async function upsertPin(input: {
  journey_id: string;
  user_id: string;
  place_id: string;
  place_name: string;
  status: PinStatus;
  year: number | null;
  cities: string[];
  note: string | null;
  lat?: number | null;
  lng?: number | null;
}): Promise<Pin> {
  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const idx = state.pins.findIndex(
      (p) =>
        p.journey_id === input.journey_id &&
        p.user_id === input.user_id &&
        p.place_id === input.place_id
    );
    const saved: Pin = {
      id: idx >= 0 ? state.pins[idx].id : `pin-${Date.now()}`,
      ...input,
      created_at: idx >= 0 ? state.pins[idx].created_at : new Date().toISOString(),
    };
    if (idx >= 0) state.pins[idx] = saved;
    else state.pins.unshift(saved);
    saveDemoState(state);
    return saved;
  }

  const { data, error } = await supabase
    .from('pins')
    .upsert(
      {
        ...input,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'journey_id,user_id,place_id' }
    )
    .select()
    .single();
  if (error) throw error;

  // Propagate this pin to the user's other Journeys of the same map_type
  const { data: sourceJourney } = await supabase
    .from('journeys')
    .select('map_type')
    .eq('id', input.journey_id)
    .single();
  if (sourceJourney?.map_type) {
    const { data: siblingJourneys } = await supabase
      .from('journeys')
      .select('id')
      .eq('map_type', sourceJourney.map_type)
      .neq('id', input.journey_id);
    const siblingIds = (siblingJourneys ?? []).map((j) => j.id as string);
    if (siblingIds.length > 0) {
      await supabase.from('pins').upsert(
        siblingIds.map((jid) => ({
          ...input,
          journey_id: jid,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: 'journey_id,user_id,place_id' }
      );
    }
  }

  return data as Pin;
}

export async function deletePin(pinId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    state.pins = state.pins.filter((p) => p.id !== pinId);
    state.comments = state.comments.filter((c) => c.pin_id !== pinId);
    state.reactions = state.reactions.filter((r) => r.pin_id !== pinId);
    saveDemoState(state);
    return;
  }
  const { error } = await supabase.from('pins').delete().eq('id', pinId);
  if (error) throw error;
}

export async function fetchJourneyComments(pinIds: string[]): Promise<PinComment[]> {
  if (pinIds.length === 0) return [];
  if (!isSupabaseConfigured || !supabase) {
    const idSet = new Set(pinIds);
    return loadDemoState().comments.filter((c) => idSet.has(c.pin_id));
  }
  const { data, error } = await supabase
    .from('pin_comments')
    .select('*')
    .in('pin_id', pinIds)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as PinComment[];
}

export async function addPinComment(
  pinId: string,
  userId: string,
  body: string
): Promise<PinComment> {
  const trimmed = body.trim();
  if (!trimmed) throw new Error('Comment cannot be empty');

  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const comment: PinComment = {
      id: `cmt-${Date.now()}`,
      pin_id: pinId,
      user_id: userId,
      body: trimmed,
      created_at: new Date().toISOString(),
    };
    state.comments.push(comment);
    saveDemoState(state);
    return comment;
  }

  const { data, error } = await supabase
    .from('pin_comments')
    .insert({ pin_id: pinId, user_id: userId, body: trimmed })
    .select()
    .single();
  if (error) throw error;
  return data as PinComment;
}

export async function fetchJourneyReactions(pinIds: string[]): Promise<PinReaction[]> {
  if (pinIds.length === 0) return [];
  if (!isSupabaseConfigured || !supabase) {
    const idSet = new Set(pinIds);
    return loadDemoState().reactions.filter((r) => idSet.has(r.pin_id));
  }
  const { data, error } = await supabase
    .from('pin_reactions')
    .select('*')
    .in('pin_id', pinIds);
  if (error) {
    // Gracefully handle if pin_reactions table hasn't been created yet
    return [];
  }
  return (data ?? []) as PinReaction[];
}

export async function togglePinReaction(
  pinId: string,
  userId: string,
  reaction: ReactionType
): Promise<{ added: boolean; record?: PinReaction }> {
  if (!isSupabaseConfigured || !supabase) {
    const state = loadDemoState();
    const existingIdx = state.reactions.findIndex(
      (r) => r.pin_id === pinId && r.user_id === userId && r.reaction === reaction
    );
    if (existingIdx >= 0) {
      state.reactions.splice(existingIdx, 1);
      saveDemoState(state);
      return { added: false };
    }
    const created: PinReaction = {
      id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      pin_id: pinId,
      user_id: userId,
      reaction,
      created_at: new Date().toISOString(),
    };
    state.reactions.push(created);
    saveDemoState(state);
    return { added: true, record: created };
  }

  const { data: existing } = await supabase
    .from('pin_reactions')
    .select('id')
    .eq('pin_id', pinId)
    .eq('user_id', userId)
    .eq('reaction', reaction)
    .maybeSingle();

  if (existing?.id) {
    await supabase.from('pin_reactions').delete().eq('id', existing.id);
    return { added: false };
  }

  const { data, error } = await supabase
    .from('pin_reactions')
    .insert({ pin_id: pinId, user_id: userId, reaction })
    .select()
    .single();
  if (error) throw error;
  return { added: true, record: data as PinReaction };
}
