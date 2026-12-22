import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addPinComment,
  createJourney,
  deletePin,
  fetchJourneyComments,
  fetchJourneyMembers,
  fetchJourneyReactions,
  fetchJourneys,
  fetchPins,
  getCurrentProfile,
  joinJourneyByCode,
  signInWithGoogle,
  signOut,
  togglePinReaction,
  upsertPin,
} from './lib/api';
import { getPlaceById } from './lib/places';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { WorldMap, type MapViewMode } from './components/WorldMap';
import { TopBar, type FilterMode } from './components/TopBar';
import { CountryDrawer } from './components/CountryDrawer';
import { JourneyModal } from './components/JourneyModal';
import { JourneyWelcomeModal } from './components/JourneyWelcomeModal';
import { LandingScreen } from './components/LandingScreen';
import { ScorecardModal } from './components/ScorecardModal';
import type {
  Journey,
  JourneyMember,
  Pin,
  PinComment,
  PinReaction,
  PlaceFeature,
  Profile,
} from './types';

export function App() {
  const [user, setUser] = useState<Profile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [activeJourneyId, setActiveJourneyId] = useState<string | null>(null);
  const [members, setMembers] = useState<JourneyMember[]>([]);
  const [pins, setPins] = useState<Pin[]>([]);
  const [comments, setComments] = useState<PinComment[]>([]);
  const [reactions, setReactions] = useState<PinReaction[]>([]);

  const [selectedPlace, setSelectedPlace] = useState<PlaceFeature | null>(null);
  const [flyToPlace, setFlyToPlace] = useState<PlaceFeature | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterMode>('wishlist');
  const [friendFilter, setFriendFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<MapViewMode>('globe');

  const [journeyModal, setJourneyModal] = useState<{
    open: boolean;
    mode: 'create' | 'join';
  }>({ open: false, mode: 'create' });
  const [scorecardOpen, setScorecardOpen] = useState(false);

  const loadWorkspace = useCallback(async (profile: Profile) => {
    const params = new URLSearchParams(window.location.search);
    const joinCode =
      params.get('join') ||
      (() => {
        try {
          return sessionStorage.getItem('pinpals_pending_join');
        } catch {
          return null;
        }
      })();
    let joinedId: string | null = null;

    if (joinCode) {
      try {
        joinedId = await joinJourneyByCode(joinCode, profile.id);
      } catch {
        // Ignore invalid invite code in URL
      }
      try {
        sessionStorage.removeItem('pinpals_pending_join');
      } catch {
        // Ignore storage errors
      }
      window.history.replaceState({}, '', window.location.pathname);
    }

    const list = await fetchJourneys();
    setJourneys(list);
    setActiveJourneyId((prev) => joinedId ?? prev ?? null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profile = await getCurrentProfile();
        if (!active) return;
        setUser(profile);
        if (profile) {
          await loadWorkspace(profile);
        }
      } finally {
        if (active) setLoadingAuth(false);
      }
    })();

    if (!isSupabaseConfigured || !supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session) {
        setUser(null);
        setJourneys([]);
        setActiveJourneyId(null);
        setPins([]);
        setComments([]);
        setReactions([]);
        return;
      }
      const profile = await getCurrentProfile();
      setUser(profile);
      if (profile) await loadWorkspace(profile);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadWorkspace]);

  useEffect(() => {
    if (!activeJourneyId) {
      setMembers([]);
      setPins([]);
      setComments([]);
      setReactions([]);
      return;
    }

    let cancelled = false;
    (async () => {
      const [m, p] = await Promise.all([
        fetchJourneyMembers(activeJourneyId),
        fetchPins(activeJourneyId),
      ]);
      if (cancelled) return;
      setMembers(m);
      setPins(p);

      const pinIds = p.map((pin) => pin.id);
      const [c, r] = await Promise.all([
        fetchJourneyComments(pinIds),
        fetchJourneyReactions(pinIds),
      ]);
      if (!cancelled) {
        setComments(c);
        setReactions(r);
      }
    })();

    if (!isSupabaseConfigured || !supabase) return;
    const sb = supabase;
    const channel = sb
      .channel(`pins:${activeJourneyId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pins', filter: `journey_id=eq.${activeJourneyId}` },
        async () => {
          const updated = await fetchPins(activeJourneyId);
          setPins(updated);
          const ids = updated.map((pin) => pin.id);
          const [c, r] = await Promise.all([
            fetchJourneyComments(ids),
            fetchJourneyReactions(ids),
          ]);
          setComments(c);
          setReactions(r);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      sb.removeChannel(channel);
    };
  }, [activeJourneyId]);

  const activeJourney = useMemo(
    () => journeys.find((j) => j.id === activeJourneyId) ?? null,
    [journeys, activeJourneyId]
  );

  // Places with 2+ Wishlist pins for Next Trip overlap mode
  const overlapPlaceIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pins) {
      if (p.status === 'wishlist') {
        counts.set(p.place_id, (counts.get(p.place_id) ?? 0) + 1);
      }
    }
    const set = new Set<string>();
    for (const [id, count] of counts.entries()) {
      if (count >= 2) set.add(id);
    }
    return set;
  }, [pins]);

  const visiblePins = useMemo(() => {
    return pins.filter((p) => {
      if (statusFilter === 'overlap') {
        if (p.status !== 'wishlist' || !overlapPlaceIds.has(p.place_id)) return false;
      } else if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false;
      }
      if (friendFilter && p.user_id !== friendFilter) return false;
      return true;
    });
  }, [pins, statusFilter, friendFilter, overlapPlaceIds]);

  const selectedPlacePins = useMemo(() => {
    if (!selectedPlace) return [];
    return pins.filter((p) => p.place_id === selectedPlace.id);
  }, [pins, selectedPlace]);

  if (loadingAuth) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Loading PinPals...
      </div>
    );
  }

  if (!user) {
    const inviteCode = new URLSearchParams(window.location.search).get('join');
    return <LandingScreen inviteCode={inviteCode} onSignIn={() => signInWithGoogle()} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-50">
      <TopBar
        journeys={journeys}
        activeJourney={activeJourney}
        members={members}
        currentUser={user}
        isDemoMode={!isSupabaseConfigured}
        statusFilter={statusFilter}
        friendFilter={friendFilter}
        viewMode={viewMode}
        onSelectJourney={(id) => {
          setActiveJourneyId(id);
          setSelectedPlace(null);
          setFriendFilter(null);
        }}
        onOpenJourneyModal={(mode) => setJourneyModal({ open: true, mode })}
        onStatusFilterChange={setStatusFilter}
        onFriendFilterChange={setFriendFilter}
        onViewModeChange={setViewMode}
        onPickPlace={(place) => {
          setFlyToPlace(place);
          setSelectedPlace(place);
        }}
        onOpenScorecard={() => setScorecardOpen(true)}
        onSignOut={() => {
          setActiveJourneyId(null);
          setSelectedPlace(null);
          signOut();
        }}
      />

      <WorldMap
        mapType={activeJourney?.map_type ?? 'world_countries'}
        viewMode={viewMode}
        pins={visiblePins}
        members={members}
        selectedPlaceId={selectedPlace?.id ?? null}
        highlightOverlap={statusFilter === 'overlap'}
        onSelectPlace={setSelectedPlace}
        flyToPlace={flyToPlace}
      />

      <CountryDrawer
        country={selectedPlace}
        pins={selectedPlacePins}
        members={members}
        comments={comments}
        reactions={reactions}
        currentUser={user}
        onClose={() => setSelectedPlace(null)}
        onSavePin={async (data) => {
          if (!activeJourney) return;
          const saved = await upsertPin({
            journey_id: activeJourney.id,
            user_id: user.id,
            ...data,
          });
          setPins((prev) => {
            const idx = prev.findIndex((p) => p.id === saved.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = saved;
              return next;
            }
            return [saved, ...prev];
          });
        }}
        onDeletePin={async (pinId) => {
          await deletePin(pinId);
          setPins((prev) => prev.filter((p) => p.id !== pinId));
        }}
        onAddComment={async (pinId, body) => {
          const created = await addPinComment(pinId, user.id, body);
          setComments((prev) => [...prev, created]);
        }}
        onToggleReaction={async (pinId, reaction) => {
          const res = await togglePinReaction(pinId, user.id, reaction);
          setReactions((prev) => {
            if (!res.added) {
              return prev.filter(
                (r) => !(r.pin_id === pinId && r.user_id === user.id && r.reaction === reaction)
              );
            }
            return res.record ? [...prev, res.record] : prev;
          });
        }}
      />

      {!activeJourney && !journeyModal.open && (
        <JourneyWelcomeModal
          user={user}
          journeys={journeys}
          onSelectJourney={(id) => {
            setActiveJourneyId(id);
            setSelectedPlace(null);
          }}
          onStartCreate={() => setJourneyModal({ open: true, mode: 'create' })}
          onStartJoin={() => setJourneyModal({ open: true, mode: 'join' })}
        />
      )}

      <ScorecardModal
        isOpen={scorecardOpen}
        journey={activeJourney}
        members={members}
        pins={pins}
        reactions={reactions}
        currentUser={user}
        onClose={() => setScorecardOpen(false)}
        onJumpToPlace={(placeId) => {
          const place = getPlaceById(activeJourney?.map_type ?? 'world_countries', placeId);
          if (place) {
            setFlyToPlace(place);
            setSelectedPlace(place);
          }
        }}
      />

      <JourneyModal
        isOpen={journeyModal.open}
        initialMode={journeyModal.mode}
        onClose={() => setJourneyModal((prev) => ({ ...prev, open: false }))}
        onCreate={async (name, mapType) => {
          const created = await createJourney(name, mapType, user.id);
          setJourneys((prev) => [...prev, created]);
          setActiveJourneyId(created.id);
          setSelectedPlace(null);
        }}
        onJoin={async (code) => {
          const joinedId = await joinJourneyByCode(code, user.id);
          const updated = await fetchJourneys();
          setJourneys(updated);
          setActiveJourneyId(joinedId);
          setSelectedPlace(null);
        }}
      />
    </div>
  );
}

export default App;
