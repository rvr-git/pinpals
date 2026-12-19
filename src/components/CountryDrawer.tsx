import { useEffect, useState } from 'react';
import { Check, MapPin, Plane, Trash2, X } from 'lucide-react';
import type { JourneyMember, Pin, PinStatus, PlaceFeature, Profile } from '../types';

interface CountryDrawerProps {
  country: PlaceFeature | null;
  pins: Pin[];
  members: JourneyMember[];
  currentUser: Profile;
  onClose: () => void;
  onSavePin: (data: {
    place_id: string;
    place_name: string;
    status: PinStatus;
    year: number | null;
    cities: string[];
    note: string | null;
    lat?: number | null;
    lng?: number | null;
  }) => Promise<void>;
  onDeletePin: (pinId: string) => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function CountryDrawer({
  country,
  pins,
  members,
  currentUser,
  onClose,
  onSavePin,
  onDeletePin,
}: CountryDrawerProps) {
  const myPin = pins.find((p) => p.user_id === currentUser.id) ?? null;

  const [status, setStatus] = useState<PinStatus>('visited');
  const [year, setYear] = useState<string>('');
  const [citiesText, setCitiesText] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!country) return;
    if (myPin) {
      setStatus(myPin.status);
      setYear(myPin.year ? String(myPin.year) : '');
      setCitiesText(myPin.cities.join(', '));
      setNote(myPin.note ?? '');
    } else {
      setStatus('visited');
      setYear(String(new Date().getFullYear()));
      setCitiesText('');
      setNote('');
    }
  }, [country?.id, myPin?.id]);

  if (!country) return null;

  const memberById = new Map(members.map((m) => [m.user_id, m]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedYear = year.trim() ? Number(year.trim()) : null;
      const cities = citiesText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      await onSavePin({
        place_id: country.id,
        place_name: country.name,
        status,
        year: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
        cities,
        note: note.trim() || null,
        lat: country.centroid[1],
        lng: country.centroid[0],
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:top-20 sm:bottom-4 sm:right-4 sm:w-96 z-30 flex flex-col bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-2xl overflow-hidden max-h-[75vh] sm:max-h-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 truncate">{country.name}</h2>
            <p className="text-xs text-slate-500 truncate">
              {country.subtitle ? `${country.subtitle} • ` : ''}
              {pins.length === 0
                ? 'No pins yet'
                : `${pins.length} ${pins.length === 1 ? 'friend' : 'friends'} pinned`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Friends' Pins List */}
        {pins.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              In this Journey
            </h3>
            {pins.map((pin) => {
              const member = memberById.get(pin.user_id);
              const color = member?.color_hex ?? '#0284C7';
              const displayName = member?.profile.display_name ?? 'Friend';
              const avatarUrl = member?.profile.avatar_url;
              const isMe = pin.user_id === currentUser.id;

              return (
                <div
                  key={pin.id}
                  className="p-3 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden"
                        style={{ backgroundColor: color }}
                      >
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                        ) : (
                          getInitials(displayName)
                        )}
                      </div>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {displayName} {isMe && <span className="text-xs text-slate-400">(You)</span>}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        pin.status === 'visited'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-violet-100 text-violet-800'
                      }`}
                    >
                      {pin.status === 'visited' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Plane className="w-3 h-3" />
                      )}
                      {pin.status === 'visited' ? 'Visited' : 'Wishlist'}
                    </span>
                  </div>

                  {(pin.year || pin.cities.length > 0) && (
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 pl-9">
                      {pin.year && <span className="font-medium text-slate-700">{pin.year}</span>}
                      {pin.year && pin.cities.length > 0 && <span>•</span>}
                      {pin.cities.length > 0 && <span>{pin.cities.join(', ')}</span>}
                    </div>
                  )}

                  {pin.note && (
                    <p className="text-xs text-slate-700 leading-relaxed pl-9">{pin.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Your Pin Form */}
        <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {myPin ? 'Update Your Pin' : 'Drop Your Pin'}
            </h3>
            {myPin && (
              <button
                type="button"
                onClick={() => onDeletePin(myPin.id)}
                className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStatus('visited')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                status === 'visited'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              Visited
            </button>
            <button
              type="button"
              onClick={() => setStatus('wishlist')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                status === 'wishlist'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              Want to Visit
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Year</label>
              <input
                type="number"
                min="1950"
                max="2040"
                placeholder="2025"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Stops / Highlights
              </label>
              <input
                type="text"
                placeholder="e.g. Tokyo, Kyoto"
                value={citiesText}
                onChange={(e) => setCitiesText(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Note</label>
            <textarea
              rows={2}
              placeholder="Share a memory or travel idea for your friends..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : myPin ? 'Save Changes' : 'Drop Pin'}
          </button>
        </form>
      </div>
    </div>
  );
}
