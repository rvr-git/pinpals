import { useMemo, useState } from 'react';
import { Check, ChevronDown, Compass, Globe, LogOut, Map, Plus, Search, Share2, Trophy } from 'lucide-react';
import { getPlacesForMapType } from '../lib/places';
import type { MapViewMode } from './WorldMap';
import type { Journey, JourneyMember, MapType, PinStatus, PlaceFeature, Profile } from '../types';

export type FilterMode = 'all' | PinStatus | 'overlap';

interface TopBarProps {
  journeys: Journey[];
  activeJourney: Journey | null;
  members: JourneyMember[];
  currentUser: Profile;
  isDemoMode: boolean;
  statusFilter: FilterMode;
  friendFilter: string | null;
  viewMode: MapViewMode;
  onSelectJourney: (journeyId: string) => void;
  onOpenJourneyModal: (mode: 'create' | 'join') => void;
  onStatusFilterChange: (status: FilterMode) => void;
  onFriendFilterChange: (userId: string | null) => void;
  onViewModeChange: (mode: MapViewMode) => void;
  onPickPlace: (place: PlaceFeature) => void;
  onOpenScorecard: () => void;
  onSignOut: () => void;
}

const MAP_BADGE: Record<MapType, string> = {
  world_countries: 'World',
  us_states: 'US States',
  national_parks: 'Parks',
};

const SEARCH_PLACEHOLDER: Record<MapType, string> = {
  world_countries: 'Search country...',
  us_states: 'Search US state...',
  national_parks: 'Search national park...',
};

export function TopBar({
  journeys,
  activeJourney,
  members,
  currentUser,
  isDemoMode,
  statusFilter,
  friendFilter,
  viewMode,
  onSelectJourney,
  onOpenJourneyModal,
  onStatusFilterChange,
  onFriendFilterChange,
  onViewModeChange,
  onPickPlace,
  onOpenScorecard,
  onSignOut,
}: TopBarProps) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const mapType: MapType = activeJourney?.map_type ?? 'world_countries';
  const places = useMemo(() => getPlacesForMapType(mapType), [mapType]);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return places
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.subtitle && p.subtitle.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [places, search]);

  const handleCopyInvite = async () => {
    if (!activeJourney) return;
    const url = `${window.location.origin}${window.location.pathname}?join=${activeJourney.invite_code}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="fixed top-2.5 left-2.5 right-2.5 z-20 flex flex-col gap-2 pointer-events-none">
      {/* Row 1: Journey Switcher + Primary Actions (always visible on mobile & desktop) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl px-2.5 py-1.5 shadow-lg pointer-events-auto max-w-full">
          <Compass className="w-4 h-4 text-sky-600 shrink-0" />
          <div className="relative min-w-0">
            <select
              value={activeJourney?.id ?? ''}
              onChange={(e) => onSelectJourney(e.target.value)}
              className="appearance-none bg-transparent pr-5 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none cursor-pointer max-w-36 sm:max-w-52 truncate"
              aria-label="Select Journey"
            >
              {journeys.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name} ({MAP_BADGE[j.map_type]})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <button
            type="button"
            onClick={() => onOpenJourneyModal('create')}
            className="ml-0.5 p-1 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 cursor-pointer shrink-0"
            title="New or Join Journey"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Globe / Flat Toggle */}
          <button
            type="button"
            onClick={() => onViewModeChange(viewMode === 'globe' ? 'flat' : 'globe')}
            className={`flex items-center gap-1 rounded-2xl px-2.5 py-1.5 text-xs font-semibold shadow-lg border transition-colors cursor-pointer ${
              viewMode === 'globe'
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-500'
                : 'bg-white/90 hover:bg-white text-slate-700 border-slate-200/80 backdrop-blur-md'
            }`}
            title={viewMode === 'globe' ? 'Switch to Flat Map' : 'Switch to 3D Globe'}
          >
            {viewMode === 'globe' ? <Map className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
            <span>{viewMode === 'globe' ? 'Flat' : 'Globe'}</span>
          </button>

          {activeJourney && (
            <button
              type="button"
              onClick={onOpenScorecard}
              className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl px-2.5 py-1.5 text-xs font-semibold shadow-lg transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="sm:hidden">Scores</span>
              <span className="hidden sm:inline">Scorecard</span>
            </button>
          )}

          {activeJourney && (
            <button
              type="button"
              onClick={handleCopyInvite}
              className="flex items-center gap-1 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl px-2.5 py-1.5 text-xs font-semibold shadow-lg transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Invite'}</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl px-2.5 py-1.5 shadow-lg text-xs">
            {isDemoMode ? (
              <span className="font-medium text-amber-700">Demo</span>
            ) : (
              <>
                <span className="hidden sm:inline font-medium text-slate-700 max-w-24 truncate">
                  {currentUser.display_name}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Search + Status Filters + Friend Filters (visible on all screen sizes) */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl px-2.5 py-1.5 shadow-lg w-40 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder={SEARCH_PLACEHOLDER[mapType]}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-xl overflow-hidden z-40 min-w-52">
              {searchResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onPickPlace(p);
                    setSearch('');
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
                >
                  <div className="font-medium truncate">{p.name}</div>
                  {p.subtitle && <div className="text-xs text-slate-400 truncate">{p.subtitle}</div>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status filter */}
        <div className="flex items-center bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-1 shadow-lg text-xs font-medium pointer-events-auto overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'visited', label: 'Visited' },
              { id: 'wishlist', label: 'Wishlist' },
              { id: 'overlap', label: 'Next Trip' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onStatusFilterChange(s.id)}
              className={`px-2 sm:px-2.5 py-1 rounded-xl whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === s.id
                  ? s.id === 'overlap'
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Friend filter pills */}
        {members.length > 0 && (
          <div className="flex items-center gap-1 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl px-2 py-1 shadow-lg pointer-events-auto overflow-x-auto max-w-full">
            {members.map((m) => {
              const active = friendFilter === m.user_id;
              return (
                <button
                  key={m.user_id}
                  type="button"
                  onClick={() => onFriendFilterChange(active ? null : m.user_id)}
                  title={`Filter by ${m.profile.display_name}`}
                  className={`w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0 transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-slate-900 ring-offset-1' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: m.color_hex }}
                >
                  {m.profile.display_name.slice(0, 2).toUpperCase()}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
