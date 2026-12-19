import { Globe, Map, Plus, Trees, Users } from 'lucide-react';
import type { Journey, MapType, Profile } from '../types';

interface JourneyWelcomeModalProps {
  user: Profile;
  journeys: Journey[];
  onSelectJourney: (journeyId: string) => void;
  onStartCreate: () => void;
  onStartJoin: () => void;
}

const MAP_META: Record<MapType, { label: string; icon: typeof Globe }> = {
  world_countries: { label: 'World Countries', icon: Globe },
  us_states: { label: 'US States', icon: Map },
  national_parks: { label: 'National Parks', icon: Trees },
};

export function JourneyWelcomeModal({
  user,
  journeys,
  onSelectJourney,
  onStartCreate,
  onStartJoin,
}: JourneyWelcomeModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">
            Welcome, {user.display_name.split(' ')[0]}!
          </h2>
          <p className="text-sm text-slate-500">
            {journeys.length > 0
              ? 'Pick a Journey to open, or start a new one with friends.'
              : 'Start your first Journey or join a friend’s map with an invite code.'}
          </p>
        </div>

        {journeys.length > 0 && (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {journeys.map((j) => {
              const meta = MAP_META[j.map_type] ?? MAP_META.world_countries;
              const Icon = meta.icon;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => onSelectJourney(j.id)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/60 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{j.name}</div>
                      <div className="text-xs text-slate-500">{meta.label}</div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-sky-600 shrink-0">Open →</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onStartCreate}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Journey
          </button>
          <button
            type="button"
            onClick={onStartJoin}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Join with Code
          </button>
        </div>
      </div>
    </div>
  );
}
