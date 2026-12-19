import { useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Flame,
  Plane,
  Share2,
  Sparkles,
  ThumbsUp,
  Trophy,
  X,
} from 'lucide-react';
import type { Journey, JourneyMember, MapType, Pin, PinReaction, Profile } from '../types';

interface ScorecardModalProps {
  isOpen: boolean;
  journey: Journey | null;
  members: JourneyMember[];
  pins: Pin[];
  reactions: PinReaction[];
  currentUser: Profile;
  onClose: () => void;
  onJumpToPlace: (placeId: string) => void;
}

interface MemberScore {
  member: JourneyMember;
  visitedCount: number;
  wishlistCount: number;
  notesCount: number;
  plusOnesReceived: number;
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
  reactions,
  currentUser,
  onClose,
  onJumpToPlace,
}: ScorecardModalProps) {
  const [copiedPassport, setCopiedPassport] = useState(false);

  if (!isOpen || !journey) return null;

  const goal = TOTAL_GOAL[journey.map_type] ?? TOTAL_GOAL.world_countries;
  const memberById = new Map(members.map((m) => [m.user_id, m]));

  // Count +1s per pin
  const plusOneByPin = new Map<string, number>();
  for (const r of reactions) {
    if (r.reaction === '+1') {
      plusOneByPin.set(r.pin_id, (plusOneByPin.get(r.pin_id) ?? 0) + 1);
    }
  }

  const scores: MemberScore[] = members
    .map((member) => {
      const userPins = pins.filter((p) => p.user_id === member.user_id);
      const visitedCount = userPins.filter((p) => p.status === 'visited').length;
      const wishlistCount = userPins.filter((p) => p.status === 'wishlist').length;
      const notesCount = userPins.filter((p) => Boolean(p.note?.trim()) || p.cities.length > 0).length;
      const plusOnesReceived = userPins.reduce(
        (sum, p) => sum + (plusOneByPin.get(p.id) ?? 0),
        0
      );
      const points = visitedCount * 10 + wishlistCount * 3 + plusOnesReceived * 2;
      return { member, visitedCount, wishlistCount, notesCount, plusOnesReceived, points };
    })
    .sort((a, b) => b.points - a.points || b.visitedCount - a.visitedCount);

  const maxPoints = Math.max(10, ...scores.map((s) => s.points));

  const uniqueVisited = new Set(
    pins.filter((p) => p.status === 'visited').map((p) => p.place_id)
  ).size;
  const uniqueWishlist = new Set(
    pins.filter((p) => p.status === 'wishlist').map((p) => p.place_id)
  ).size;

  // Next Trip Together: places where 2+ friends have Wishlist pins
  const wishlistByPlace = new Map<string, { name: string; count: number }>();
  for (const p of pins) {
    if (p.status !== 'wishlist') continue;
    const prev = wishlistByPlace.get(p.place_id);
    wishlistByPlace.set(p.place_id, {
      name: p.place_name,
      count: (prev?.count ?? 0) + 1,
    });
  }
  const nextTripOverlaps = Array.from(wishlistByPlace.entries())
    .filter(([, v]) => v.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5);

  // Top +1'd Pins
  const topPlusOnePins = pins
    .map((pin) => ({ pin, count: plusOneByPin.get(pin.id) ?? 0 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const topVisited = [...scores].sort((a, b) => b.visitedCount - a.visitedCount)[0];
  const topDreamer = [...scores].sort((a, b) => b.wishlistCount - a.wishlistCount)[0];
  const topStoryteller = [...scores].sort((a, b) => b.notesCount - a.notesCount)[0];

  // Current user's Passport & Milestones
  const myIndex = scores.findIndex((s) => s.member.user_id === currentUser.id);
  const myScore = scores[myIndex];
  const myPct = myScore ? Math.round((myScore.visitedCount / goal.total) * 100) : 0;

  const milestones = [
    { label: 'First Pin', unlocked: (myScore?.visitedCount ?? 0) + (myScore?.wishlistCount ?? 0) >= 1 },
    { label: '5+ Visited', unlocked: (myScore?.visitedCount ?? 0) >= 5 },
    { label: '10% Explored', unlocked: myPct >= 10 },
    { label: 'Crew Overlap', unlocked: nextTripOverlaps.length > 0 },
  ];

  const handleCopyPassport = async () => {
    const unlockedLabels = milestones.filter((m) => m.unlocked).map((m) => m.label);
    const lines = [
      `🌍 ${currentUser.display_name}'s PinPals Passport — ${journey.name}`,
      `🏅 Rank #${myIndex >= 0 ? myIndex + 1 : 1} • ${myScore?.points ?? 0} pts`,
      `✅ ${myScore?.visitedCount ?? 0} visited (${myPct}% of ${goal.total} ${goal.unit}) • ✈️ ${myScore?.wishlistCount ?? 0} wishlist`,
      unlockedLabels.length ? `🎖️ Badges: ${unlockedLabels.join(', ')}` : '',
    ].filter(Boolean);
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedPassport(true);
    setTimeout(() => setCopiedPassport(false), 2000);
  };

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
              <p className="text-xs text-sky-100">10 pts Visited • 3 pts Wishlist • 2 pts per +1</p>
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

          {/* Shareable Passport & Milestones */}
          <div className="p-3.5 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-300 font-medium">Your Travel Passport</div>
                <div className="text-sm font-bold">
                  {myScore?.visitedCount ?? 0} Visited ({myPct}%) • {myScore?.points ?? 0} pts
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyPassport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                {copiedPassport ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                {copiedPassport ? 'Copied!' : 'Share Passport'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {milestones.map((m) => (
                <span
                  key={m.label}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    m.unlocked
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {m.unlocked ? '✓ ' : ''}
                  {m.label}
                </span>
              ))}
            </div>
          </div>

          {/* Next Trip Together (2+ Wishlist Overlaps) */}
          {nextTripOverlaps.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Next Trip Together (2+ Friends Want to Go)
              </h3>
              <div className="flex flex-wrap gap-2">
                {nextTripOverlaps.map(([placeId, info]) => (
                  <button
                    key={placeId}
                    type="button"
                    onClick={() => {
                      onJumpToPlace(placeId);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-xs font-semibold text-violet-800 cursor-pointer"
                  >
                    <Plane className="w-3.5 h-3.5" />
                    <span>{info.name}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px]">
                      {info.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Most +1'd Pins */}
          {topPlusOnePins.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Most +1&apos;d Pins
              </h3>
              <div className="space-y-1.5">
                {topPlusOnePins.map(({ pin, count }) => {
                  const author = memberById.get(pin.user_id)?.profile.display_name ?? 'Friend';
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => {
                        onJumpToPlace(pin.place_id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/80 hover:bg-amber-100/70 border border-amber-200/80 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900">{pin.place_name}</span>
                        <span className="text-xs text-slate-500"> • by {author}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-xs font-bold shrink-0">
                        <ThumbsUp className="w-3 h-3" />+{count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
