import { useEffect, useState } from 'react';
import { Globe, Map, Trees, X } from 'lucide-react';
import type { MapType } from '../types';

interface JourneyModalProps {
  isOpen: boolean;
  initialMode: 'create' | 'join';
  onClose: () => void;
  onCreate: (name: string, mapType: MapType) => Promise<void>;
  onJoin: (code: string) => Promise<void>;
}

const MAP_OPTIONS: { value: MapType; label: string; desc: string; icon: typeof Globe }[] = [
  { value: 'world_countries', label: 'World', desc: 'Countries', icon: Globe },
  { value: 'us_states', label: 'US States', desc: '50 States', icon: Map },
  { value: 'national_parks', label: 'Parks', desc: 'National Parks', icon: Trees },
];

export function JourneyModal({
  isOpen,
  initialMode,
  onClose,
  onCreate,
  onJoin,
}: JourneyModalProps) {
  const [mode, setMode] = useState<'create' | 'join'>(initialMode);
  const [mapType, setMapType] = useState<MapType>('world_countries');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'create') {
        await onCreate(value, mapType);
      } else {
        const codeMatch = value.match(/join=([a-zA-Z0-9_-]+)/);
        await onJoin(codeMatch ? codeMatch[1] : value);
      }
      setValue('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setError(null);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                mode === 'create'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Start a Journey
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setError(null);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                mode === 'join'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Join with Code
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {mode === 'create' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                What are you tracking?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {MAP_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = mapType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMapType(opt.value)}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-50 border-sky-500 text-sky-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="text-xs font-semibold">{opt.label}</span>
                      <span className="text-[11px] opacity-75">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {mode === 'create' ? 'Journey Name' : 'Invite Code or Link'}
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder={
                mode === 'create'
                  ? mapType === 'us_states'
                    ? 'e.g. 50 States Roadtrip'
                    : mapType === 'national_parks'
                      ? 'e.g. Parks Bucket List'
                      : 'e.g. College Crew'
                  : 'e.g. states50 or paste link'
              }
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {submitting
              ? 'Working...'
              : mode === 'create'
                ? 'Create Journey'
                : 'Join Journey'}
          </button>
        </form>
      </div>
    </div>
  );
}
