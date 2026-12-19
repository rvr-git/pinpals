import { Compass, Globe, MapPin, Plane, Sparkles, Trees, Users } from 'lucide-react';
import { WorldMap } from './WorldMap';
import { INITIAL_DEMO_MEMBERS, INITIAL_DEMO_PINS } from '../lib/demoData';

interface LandingScreenProps {
  inviteCode: string | null;
  onSignIn: () => void;
}

export function LandingScreen({ inviteCode, onSignIn }: LandingScreenProps) {
  return (
    <div className="relative w-full h-full overflow-y-auto bg-sky-50">
      {/* Live Apple Maps-style preview in background */}
      <div className="fixed inset-0 pointer-events-none opacity-80">
        <WorldMap
          mapType="world_countries"
          viewMode="globe"
          pins={INITIAL_DEMO_PINS.filter((p) => p.journey_id === 'journey-euro-asia')}
          members={INITIAL_DEMO_MEMBERS.filter((m) => m.journey_id === 'journey-euro-asia')}
          selectedPlaceId={null}
          onSelectPlace={() => {}}
          flyToPlace={null}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/35 via-slate-900/25 to-slate-900/55 backdrop-blur-[2px]" />
      </div>

      {/* Foreground Hero Card */}
      <div className="relative z-10 min-h-full flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-2xl w-full bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/60 overflow-hidden">
          {inviteCode && (
            <div className="bg-gradient-to-r from-sky-600 to-indigo-600 px-6 py-3 text-white flex items-center justify-center gap-2 text-xs sm:text-sm font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                You&apos;ve been invited to join a Journey! Sign in below to view friends&apos; pins
                and drop yours.
              </span>
            </div>
          )}

          <div className="p-6 sm:p-9 space-y-7">
            {/* Brand + Headline */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-lg shadow-sky-600/25 shrink-0">
                <Compass className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-600">
                  <span>PinPals</span>
                  <span>•</span>
                  <span>Shared Travel Maps</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Track the world together with friends.
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Drop pins on countries, US states, and national parks you&apos;ve visited or want to
              explore next. See where your friends have been, swap notes, and plan future trips on
              one shared interactive map.
            </p>

            {/* 3 Feature Highlights */}
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-slate-900">Visited &amp; Wishlist</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Log years, cities, and memories for places you&apos;ve been—or pin your bucket
                  list.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-slate-900">Friend Avatars</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Every friend gets a color-coded pin so you can see who&apos;s been where at a
                  glance.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Trees className="w-4 h-4" />
                </div>
                <div className="text-sm font-semibold text-slate-900">3 Map Modes</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Track <Globe className="w-3 h-3 inline -mt-0.5" /> World Countries, all 50 US
                  States, or National Parks.
                </p>
              </div>
            </div>

            {/* Sign-in CTA */}
            <div className="pt-1 space-y-3">
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold shadow-lg transition-all flex items-center justify-center gap-3 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"
                  />
                </svg>
                <span>{inviteCode ? 'Continue with Google to Join' : 'Continue with Google'}</span>
                <Plane className="w-4 h-4 opacity-70" />
              </button>
              <p className="text-center text-xs text-slate-400">
                We only use your Google name and profile photo for your map pins. Never any spam.{' '}
                <a
                  href="/privacy.html"
                  className="underline hover:text-slate-600"
                  target="_blank"
                  rel="noreferrer"
                >
                  Privacy Policy
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
