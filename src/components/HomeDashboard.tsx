import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChevronRight,
  Flame,
  Pin,
  Play,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react';
import React, { useMemo } from 'react';
import { EXAM_TRACKS, VERIFIED_UPDATES, validateSubjectCombination } from '../data/subjectRules';
import type {
  ActiveCBTSession,
  AppTab,
  ExamAttempt,
  MistakeRecord,
  SubjectName,
  UserProfile,
} from '../types/readyspace';

interface HomeDashboardProps {
  profile: UserProfile;
  attempts: ExamAttempt[];
  mistakes: MistakeRecord[];
  activeSession: ActiveCBTSession | null;
  onStartTrapDrill: () => void;
  onStartWeeklyChallenge: () => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onNavigate: (tab: AppTab) => void;
  onEditOnboarding: () => void;
  onPracticeSubject: (subject: SubjectName) => void;
}

const ReadinessRing: React.FC<{ percent: number }> = ({ percent }) => {
  const r = 20;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, percent)) / 100) * c;
  const stroke =
    percent >= 70 ? '#65A30D' : percent >= 45 ? '#4F46E5' : '#B91C1C';
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r={r} fill="none" stroke="#ECEAE3" strokeWidth="4.5" />
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 24 24)"
      />
      <text
        x="24"
        y="28"
        textAnchor="middle"
        className="fill-[#111827] font-mono text-[11px] font-semibold"
      >
        {percent}%
      </text>
    </svg>
  );
};

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  profile,
  attempts,
  mistakes,
  activeSession,
  onStartTrapDrill,
  onStartWeeklyChallenge,
  onResumeSession,
  onDiscardSession,
  onNavigate,
  onEditOnboarding,
  onPracticeSubject,
}) => {
  const trackInfo = EXAM_TRACKS.find((t) => t.id === profile.track) ?? EXAM_TRACKS[0];

  const daysLeft = useMemo(() => {
    const diff = new Date(profile.examDateIso).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / 86400_000));
  }, [profile.examDateIso]);

  const comboCheck = useMemo(
    () => validateSubjectCombination(profile.targetCourse, profile.subjects),
    [profile.targetCourse, profile.subjects],
  );

  const subjectReadiness = useMemo(() => {
    return profile.subjects.map((subject) => {
      let total = 0;
      let correct = 0;
      for (const att of attempts) {
        const s = att.perSubject[subject];
        if (s) {
          total += s.total;
          correct += s.correct;
        }
      }
      const openMistakes = mistakes.filter((m) => m.subject === subject && !m.cleared).length;
      const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
      return { subject, pct, total, openMistakes };
    });
  }, [profile.subjects, attempts, mistakes]);

  const pendingMistakes = mistakes.filter((m) => !m.cleared).length;
  const latestScore = attempts.length > 0 ? attempts[attempts.length - 1].utmeScore : 0;
  const relevantUpdates = VERIFIED_UPDATES.filter(
    (u) => u.pinned || u.track === profile.track || u.track === 'ALL',
  );

  return (
    <div className="space-y-6">
      {/* Resume auto-saved session strip */}
      {activeSession && (
        <div className="rounded-xl border border-[#B45309]/40 bg-[#FEF3C7]/70 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <RotateCcw className="h-4 w-4 text-[#B45309] shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold text-[#78350F]">
                Unfinished CBT saved locally:
              </span>{' '}
              <span className="text-[#78350F]">
                {activeSession.title} · {Object.keys(activeSession.answers).length}/
                {activeSession.questionIds.length} answered
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResumeSession}
              className="rs-focus min-h-[40px] px-4 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] whitespace-nowrap"
            >
              Resume Session
            </button>
            <button
              type="button"
              onClick={onDiscardSession}
              className="rs-focus min-h-[40px] px-3 rounded-lg text-xs font-medium text-[#78350F] hover:bg-black/5 whitespace-nowrap"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Subject mismatch alert if user has wrong combo */}
      {!comboCheck.isValid && (
        <button
          type="button"
          onClick={onEditOnboarding}
          className="rs-focus w-full text-left rounded-xl border border-[#B91C1C]/40 bg-[#FEE2E2]/80 px-4 py-3 flex items-center justify-between gap-3"
        >
          <span className="flex items-start gap-2.5 text-sm text-[#7F1D1D]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#B91C1C]" />
            <span>
              <strong>Combo mismatch for {profile.targetCourse}:</strong> {comboCheck.message}
            </span>
          </span>
          <span className="text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
            Fix now
          </span>
        </button>
      )}

      {/* Dominant Hero Anchor + Countdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-2xl bg-[#4F46E5] text-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs text-white/75">
              {trackInfo.label} · {profile.targetSchool} · {profile.targetCourse}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Today’s 5-Minute Trap-First Drill
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
              Five high-miss exam questions picked from your four subjects. Spot the distractor before it costs you marks in the real hall.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartTrapDrill}
              className="rs-focus inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-[#84CC16] text-[#111827] text-sm font-bold hover:bg-[#A3E635] transition-colors whitespace-nowrap"
            >
              <Play className="h-4 w-4 shrink-0" />
              <span>Start 5-Min Drill</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cbt')}
              className="rs-focus inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <span>Full CBT Simulator</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Countdown card */}
        <div className="lg:col-span-4 rs-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
              <CalendarClock className="h-4 w-4 text-[#4F46E5]" />
              <span>{trackInfo.label} countdown</span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-5xl font-bold tabular-nums text-[#111827]">
                {daysLeft}
              </span>
              <span className="text-sm font-medium text-[#4B5563]">days remaining</span>
            </div>
            <p className="mt-2 text-xs text-[#4B5563]">
              Target sitting:{' '}
              {new Date(profile.examDateIso).toLocaleDateString('en-NG', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
            <span className="text-xs text-[#4B5563]">
              {profile.tier === 'pro' ? 'Pro Plan active' : 'Free Starter plan'}
            </span>
            <button
              type="button"
              onClick={onEditOnboarding}
              className="rs-focus text-xs font-semibold text-[#4F46E5] hover:underline whitespace-nowrap"
            >
              Edit combo
            </button>
          </div>
        </div>
      </section>

      {/* Full-width 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#84CC16]/60 bg-[#ECFCCB] px-4 py-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#3F6212]">
            <Flame className="h-3.5 w-3.5 text-[#4D7C0F]" />
            <span>Study streak</span>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111827]">
            {profile.streakDays}d
          </p>
        </div>
        <div className="rs-card px-4 py-4">
          <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
            <Zap className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span>Total XP</span>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
            {profile.xp}
          </p>
        </div>
        <div className="rs-card px-4 py-4">
          <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
            <Trophy className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span>Latest mock</span>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
            {latestScore}
            <span className="text-xs font-normal text-[#4B5563]">/400</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="rs-focus rs-card px-4 py-4 text-left hover:border-[#4F46E5] transition-colors"
        >
          <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
            <BookOpen className="h-3.5 w-3.5 text-[#B91C1C]" />
            <span>Mistakes to clear</span>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
            {pendingMistakes}
          </p>
        </button>
      </section>

      {/* Main 2-column body: Subject Readiness + Updates & Challenge */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-subject readiness meters */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold text-[#111827]">
              Subject readiness
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="rs-focus text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              View analytics
            </button>
          </div>
          <div className="rs-card divide-y divide-[#E5E3DC]">
            {subjectReadiness.map((row) => (
              <button
                key={row.subject}
                type="button"
                onClick={() => onPracticeSubject(row.subject)}
                className="rs-focus w-full min-h-[72px] px-4 sm:px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#FAF9F6] first:rounded-t-2xl last:rounded-b-2xl transition-colors"
              >
                <ReadinessRing percent={row.pct} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111827] truncate">
                    {row.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563] tabular-nums">
                    {row.total} answered · {row.openMistakes} active trap
                    {row.openMistakes === 1 ? '' : 's'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-[#4B5563] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Active Weekly Challenge + Pinned Verified Updates */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Weekly Challenge Banner */}
          <div className="rounded-2xl p-5 bg-[#111827] text-[#FAF9F6] border border-[#111827]">
            <p className="text-xs font-semibold text-[#84CC16]">
              Weekly Challenge · Tie-break by speed
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-white">
              Beat the 6-question timed sprint
            </h3>
            <p className="mt-1 text-xs text-white/75 leading-relaxed">
              Equal scores rank by fastest completion time on the ReadySpace leaderboard.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={onStartWeeklyChallenge}
                className="rs-focus min-h-[42px] px-4 rounded-lg bg-[#84CC16] text-[#111827] text-xs font-bold hover:bg-[#A3E635] transition-colors whitespace-nowrap"
              >
                Take Weekly Challenge
              </button>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="rs-focus min-h-[42px] px-2 text-xs font-semibold text-white/85 hover:text-[#BEF264] hover:underline whitespace-nowrap"
              >
                Leaderboard
              </button>
            </div>
          </div>

          {/* Pinned verified updates */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Pinned verified updates
            </h2>
            <div className="rs-card divide-y divide-[#E5E3DC]">
              {relevantUpdates.map((upd) => (
                <article key={upd.id} className="p-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
                    <Pin className="h-3.5 w-3.5 text-[#4F46E5] shrink-0" />
                    <span className="font-medium text-[#4F46E5]">{upd.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>{upd.dateLabel}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#111827]">
                    {upd.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                    {upd.summary}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
