import { Award, Compass, Flame, Plane, Sparkles, Trophy, X } from 'lucide-react';
import type { Journey, JourneyMember, MapType, Pin, Profile } from '../types';

interface ScorecardModalProps {
  isOpen: boolean;
  journey: Journey | null;
  members: JourneyMember[];
  pins: Pin[];
  currentUser: Profile;
  onClose: () => void;
}

interface MemberScore {
  member: JourneyMember;
  visitedCount: number;
  wishlistCount: number;
  notesCount: number;
  points: number;
}

const TOTAL_GOAL: Record<MapType, { total: number; unit: string }> = {
  world_countries: { total: 195, unit: 'countries' },
  us_states: { total: 50, unit: 'states' },
  national_parks: { total: 84, unit: 'parks' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function getRankMedal(index: number): string {
  if (index === 0) return '🥇';
  if (index === 1) return '🥈';
  if (index === 2) return '🥉';
  return `#${index + 1}`;
}

export function ScorecardModal({
  isOpen,
  journey,
  members,
  pins,
  currentUser,
  onClose,
}: ScorecardModalProps) {
  if (!isOpen || !journey) return null;

  const goal = TOTAL_GOAL[journey.map_type] ?? TOTAL_GOAL.world_countries;

  const scores: MemberScore[] = members
    .map((member) => {
      const userPins = pins.filter((p) => p.user_id === member.user_id);
      const visitedCount = userPins.filter((p) => p.status === 'visited').length;
      const wishlistCount = userPins.filter((p) => p.status === 'wishlist').length;
      const notesCount = userPins.filter((p) => Boolean(p.note?.trim()) || p.cities.length > 0).length;
      const points = visitedCount * 10 + wishlistCount * 3;
      return { member, visitedCount, wishlistCount, notesCount, points };
    })
    .sort((a, b) => b.points - a.points || b.visitedCount - a.visitedCount);

  const maxPoints = Math.max(10, ...scores.map((s) => s.points));

  const uniqueVisited = new Set(
    pins.filter((p) => p.status === 'visited').map((p) => p.place_id)
  ).size;
  const uniqueWishlist = new Set(
    pins.filter((p) => p.status === 'wishlist').map((p) => p.place_id)
  ).size;

  const topVisited = [...scores].sort((a, b) => b.visitedCount - a.visitedCount)[0];
  const topDreamer = [...scores].sort((a, b) => b.wishlistCount - a.wishlistCount)[0];
  const topStoryteller = [...scores].sort((a, b) => b.notesCount - a.notesCount)[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-sky-600 to-indigo-600 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">{journey.name} Scorecard</h2>
              <p className="text-xs text-sky-100">10 pts per Visited • 3 pts per Wishlist</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
            aria-label="Close scorecard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Group Combined Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Compass className="w-3.5 h-3.5" />
                Crew Visited
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {uniqueVisited}{' '}
                <span className="text-xs font-medium text-slate-500">
                  / {goal.total} {goal.unit}
                </span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700">
                <Plane className="w-3.5 h-3.5" />
                Crew Wishlist
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {uniqueWishlist}{' '}
                <span className="text-xs font-medium text-slate-500">{goal.unit}</span>
              </div>
            </div>
          </div>

          {/* Fun Awards */}
          {pins.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Crew Awards
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {topVisited && topVisited.visitedCount > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100">
                    <div className="flex items-center gap-1 text-xs font-semibold text-amber-800">
                      <Flame className="w-3.5 h-3.5" />
                      Trailblazer
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-1 truncate">
                      {topVisited.member.profile.display_name}
                    </div>
                    <div className="text-[11px] text-amber-700">
                      {topVisited.visitedCount} visited
                    </div>
                  </div>
                )}
                {topDreamer && topDreamer.wishlistCount > 0 && (
                  <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-100">
                    <div className="flex items-center gap-1 text-xs font-semibold text-violet-800">
                      <Sparkles className="w-3.5 h-3.5" />
                      Big Dreamer
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-1 truncate">
                      {topDreamer.member.profile.display_name}
                    </div>
                    <div className="text-[11px] text-violet-700">
                      {topDreamer.wishlistCount} wishlist
                    </div>
                  </div>
                )}
                {topStoryteller && topStoryteller.notesCount > 0 && (
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100">
                    <div className="flex items-center gap-1 text-xs font-semibold text-sky-800">
                      <Award className="w-3.5 h-3.5" />
                      Storyteller
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-1 truncate">
                      {topStoryteller.member.profile.display_name}
                    </div>
                    <div className="text-[11px] text-sky-700">
                      {topStoryteller.notesCount} stories
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Leaderboard */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Leaderboard
            </h3>
            {scores.map((row, idx) => {
              const { member, visitedCount, wishlistCount, points } = row;
              const isMe = member.user_id === currentUser.id;
              const barWidth = Math.max(4, Math.round((points / maxPoints) * 100));

              return (
                <div
                  key={member.user_id}
                  className={`p-3 rounded-2xl border space-y-2 ${
                    idx === 0 && points > 0
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-slate-50/80 border-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center text-sm font-bold shrink-0">
                        {getRankMedal(idx)}
                      </span>
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden"
                        style={{ backgroundColor: member.color_hex }}
                      >
                        {member.profile.avatar_url ? (
                          <img
                            src={member.profile.avatar_url}
                            alt={member.profile.display_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getInitials(member.profile.display_name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {member.profile.display_name}{' '}
                          {isMe && <span className="text-xs text-slate-400 font-normal">(You)</span>}
                        </div>
                        <div className="text-xs text-slate-500">
                          {visitedCount} visited • {wishlistCount} wishlist
                        </div>
                      </div>
                    </div>

                    <div className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-900 shrink-0 shadow-2xs">
                      {points} pts
                    </div>
                  </div>

                  {/* Score progress bar */}
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: member.color_hex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
