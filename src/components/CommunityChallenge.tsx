import { Calendar, Check, Copy, ExternalLink, MessageCircle, Trophy, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { SEED_LEADERBOARD } from '../data/subjectRules';
import type { WeeklyBest } from '../services/storage';
import type { LeaderboardEntry, UserProfile } from '../types/readyspace';

interface CommunityChallengeProps {
  profile: UserProfile;
  weeklyBest: WeeklyBest | null;
  onStartWeeklyChallenge: () => void;
  onToggleMockRsvp: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function getNextSaturdayLabel(): string {
  const d = new Date();
  const daysUntilSat = (6 - d.getDay() + 7) % 7 || 7;
  const nextSat = new Date(d.getTime() + daysUntilSat * 86400_000);
  return nextSat.toLocaleDateString('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

export const CommunityChallenge: React.FC<CommunityChallengeProps> = ({
  profile,
  weeklyBest,
  onStartWeeklyChallenge,
  onToggleMockRsvp,
}) => {
  const [copiedRef, setCopiedRef] = useState(false);

  const rankedBoard = useMemo<LeaderboardEntry[]>(() => {
    const entries: LeaderboardEntry[] = [...SEED_LEADERBOARD];
    if (weeklyBest) {
      entries.push({
        id: 'current-user',
        name: `${profile.name} (You)`,
        school: `${profile.targetSchool.split('(')[1]?.replace(')', '') ?? profile.targetSchool} · ${profile.targetCourse.split(' ')[0]}`,
        score: weeklyBest.score,
        completionSeconds: weeklyBest.completionSeconds,
        streak: profile.streakDays,
        isCurrentUser: true,
      });
    }
    // Primary sort: higher score; tie-break: faster completion time
    return entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.completionSeconds - b.completionSeconds;
    });
  }, [profile, weeklyBest]);

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(
        `Prepare for JAMB/Post-UTME offline on ReadySpace. Use my referral code ${profile.referralCode} for bonus mock access.`,
      );
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      setCopiedRef(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Community & Weekly Challenge
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Compete nationwide every week. Tied scores break automatically by fastest completion time.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartWeeklyChallenge}
          className="rs-focus min-h-[44px] px-5 rounded-lg bg-[#84CC16] text-[#111827] text-sm font-bold hover:bg-[#A3E635] self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          Start Weekly Challenge
        </button>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Leaderboard */}
        <div className="lg:col-span-7 rs-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#B45309]" />
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Weekly leaderboard
              </h2>
            </div>
            <span className="text-xs text-[#4B5563]">Tie-break: time</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] text-xs text-[#4B5563] border-b border-[#E5E3DC]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Rank</th>
                  <th className="py-2.5 px-4 font-medium">Candidate</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score</th>
                  <th className="py-2.5 px-4 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DC]">
                {rankedBoard.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={row.isCurrentUser ? 'bg-[#ECFCCB]/80' : 'bg-white'}
                  >
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums text-[#111827]">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#111827]">{row.name}</p>
                      <p className="text-xs text-[#4B5563]">{row.school}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#4F46E5]">
                      {row.score}/400
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#4B5563]">
                      {formatDuration(row.completionSeconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!weeklyBest && (
            <p className="px-5 py-3 text-xs text-[#4B5563] border-t border-[#E5E3DC] bg-[#FAF9F6]/60">
              Complete this week’s 6-question timed sprint to lock your rank onto the board.
            </p>
          )}
        </div>

        {/* Right column: Saturday Mock, Referral Box, WhatsApp Links */}
        <div className="lg:col-span-5 space-y-4">
          {/* Saturday Mock Room */}
          <div className="rs-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#4F46E5]">
              <Calendar className="h-4 w-4" />
              <span>Saturday Mock Room · 10:00 AM WAT</span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#111827]">
              {getNextSaturdayLabel()} Live Mock
            </h3>
            <p className="text-xs text-[#4B5563] leading-relaxed">
              Synchronized 4-subject mock under real JAMB hall timing with instant breakdown when the room closes.
            </p>
            <button
              type="button"
              onClick={onToggleMockRsvp}
              className={`rs-focus w-full min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                profile.mockRsvp
                  ? 'bg-[#D1FAE5] text-[#064E3B] border border-[#047857]/30'
                  : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
              }`}
            >
              {profile.mockRsvp ? 'Seat reserved — tap to cancel' : 'Reserve my mock seat'}
            </button>
          </div>

          {/* Referral Code Box */}
          <div className="rs-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563]">
                <Users className="h-4 w-4 text-[#4F46E5]" />
                <span>Invite friends</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-[#4F46E5]">
                {profile.referralsCount}/3 to 7d Pro
              </span>
            </div>
            <p className="text-xs text-[#4B5563]">
              Share your code with classmates. Three active referrals unlock 7 days of ReadySpace Pro.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-h-[44px] rounded-lg bg-[#FAF9F6] border border-[#E5E3DC] px-3 flex items-center font-mono text-sm font-semibold text-[#111827]">
                {profile.referralCode}
              </div>
              <button
                type="button"
                onClick={handleCopyRef}
                className="rs-focus min-h-[44px] px-4 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-[#4F46E5] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedRef ? <Check className="h-3.5 w-3.5 text-[#6EE7B7]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedRef ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* WhatsApp Community & Help Desk */}
          <div className="rs-card p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#111827]">
              WhatsApp Community & Help Desk
            </h3>
            <a
              href="https://wa.me/2348000000000?text=Hi%20ReadySpace%20team%2C%20please%20add%20me%20to%20the%20UTME%20study%20group."
              target="_blank"
              rel="noreferrer"
              className="rs-focus w-full min-h-[44px] px-4 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#FAF9F6] flex items-center justify-between text-sm font-medium text-[#111827]"
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#047857]" />
                <span>Join UTME & UNIBEN Study Group</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#4B5563]" />
            </a>
            <a
              href="https://wa.me/2348000000000?text=Hello%20ReadySpace%20Help%20Desk%2C%20I%20need%20help%20with%20my%20exam%20prep."
              target="_blank"
              rel="noreferrer"
              className="rs-focus w-full min-h-[44px] px-4 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#FAF9F6] flex items-center justify-between text-sm font-medium text-[#111827]"
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#4F46E5]" />
                <span>Message ReadySpace Help Desk</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 text-[#4B5563]" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
