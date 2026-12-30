import { Check, Copy, ExternalLink, Share2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { ExamAttempt, MistakeRecord, SubjectName, UserProfile } from '../types/readyspace';

interface AnalyticsParentCardProps {
  profile: UserProfile;
  attempts: ExamAttempt[];
  mistakes: MistakeRecord[];
  onDrillSubject: (subject: SubjectName) => void;
}

const JAMB_TARGET_SEC_PER_Q = 27;

export const AnalyticsParentCard: React.FC<AnalyticsParentCardProps> = ({
  profile,
  attempts,
  mistakes,
  onDrillSubject,
}) => {
  const [copied, setCopied] = useState(false);

  const subjectStats = useMemo(() => {
    return profile.subjects.map((subject) => {
      let total = 0;
      let correct = 0;
      let seconds = 0;
      for (const att of attempts) {
        const s = att.perSubject[subject];
        if (s) {
          total += s.total;
          correct += s.correct;
          seconds += s.seconds;
        }
      }
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      const avgSec = total > 0 ? Math.round(seconds / total) : 0;
      return { subject, total, correct, accuracy, avgSec };
    });
  }, [profile.subjects, attempts]);

  const sortedByWeak = [...subjectStats].sort((a, b) => a.accuracy - b.accuracy);
  const weakest = sortedByWeak[0];
  const strongest = sortedByWeak[sortedByWeak.length - 1];

  const recentScores = attempts.slice(-8);
  const avgScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.utmeScore, 0) / attempts.length)
      : 0;
  const activeMistakes = mistakes.filter((m) => !m.cleared).length;

  // Radar chart polygon math (4 axes)
  const radarSize = 240;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const maxR = 82;

  const radarPoints = subjectStats.map((stat, idx) => {
    const angle = (Math.PI * 2 * idx) / Math.max(1, subjectStats.length) - Math.PI / 2;
    const r = (Math.max(12, stat.accuracy) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      lx: cx + (maxR + 24) * Math.cos(angle),
      ly: cy + (maxR + 20) * Math.sin(angle),
      stat,
    };
  });
  const radarPolygon = radarPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Score history line chart math
  const chartW = 520;
  const chartH = 170;
  const padX = 36;
  const padY = 20;
  const linePts = recentScores.map((att, idx) => {
    const x =
      recentScores.length === 1
        ? chartW / 2
        : padX + (idx / (recentScores.length - 1)) * (chartW - padX * 2);
    const y = padY + (1 - Math.min(400, Math.max(0, att.utmeScore)) / 400) * (chartH - padY * 2);
    return { x, y, att };
  });
  const linePath = linePts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const parentSummaryText = useMemo(() => {
    return [
      `ReadySpace Weekly Parent Update`,
      `Student: ${profile.name}`,
      `Goal: ${profile.targetCourse} at ${profile.targetSchool}`,
      `Streak: ${profile.streakDays} days · Total XP: ${profile.xp}`,
      `Average Mock Score: ${avgScore}/400 (${attempts.length} sessions completed)`,
      strongest ? `Strongest Subject: ${strongest.subject} (${strongest.accuracy}%)` : '',
      weakest ? `Focus Needed: ${weakest.subject} (${weakest.accuracy}%)` : '',
      `Open Mistake Notebook Traps: ${activeMistakes}`,
      `Generated offline in ReadySpace PWA`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [profile, avgScore, attempts.length, strongest, weakest, activeMistakes]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(parentSummaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.name} — ReadySpace Weekly Progress`,
          text: parentSummaryText,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fallback to copy
      }
    }
    await handleCopy();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(parentSummaryText)}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
          Analytics & Parent Card
        </h1>
        <p className="mt-1 text-sm text-[#4B5563]">
          Spot weak subjects, compare speed against the 27s/question JAMB pace, and send a 1-tap weekly update home.
        </p>
      </div>

      {/* Top Row: Radar + Weak-Spot List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rs-card p-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-baseline justify-between">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Weak-spot radar
            </h2>
            <span className="text-xs text-[#4B5563]">Accuracy %</span>
          </div>

          <svg
            viewBox={`0 0 ${radarSize} ${radarSize}`}
            className="w-full max-w-[260px] h-auto my-2"
            role="img"
            aria-label="Radar chart of accuracy across your 4 subjects"
          >
            {[0.25, 0.5, 0.75, 1].map((scale) => {
              const pts = subjectStats
                .map((_, idx) => {
                  const angle = (Math.PI * 2 * idx) / Math.max(1, subjectStats.length) - Math.PI / 2;
                  const x = cx + maxR * scale * Math.cos(angle);
                  const y = cy + maxR * scale * Math.sin(angle);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={scale}
                  points={pts}
                  fill="none"
                  stroke="#E5E3DC"
                  strokeWidth="1"
                />
              );
            })}
            {radarPoints.map((p) => (
              <line
                key={`axis-${p.stat.subject}`}
                x1={cx}
                y1={cy}
                x2={cx + maxR * Math.cos(Math.atan2(p.y - cy, p.x - cx))}
                y2={cy + maxR * Math.sin(Math.atan2(p.y - cy, p.x - cx))}
                stroke="#E5E3DC"
                strokeWidth="1"
              />
            ))}
            <polygon
              points={radarPolygon}
              fill="#4F46E5"
              fillOpacity="0.18"
              stroke="#4F46E5"
              strokeWidth="2"
            />
            {radarPoints.map((p) => (
              <g key={p.stat.subject}>
                <circle cx={p.x} cy={p.y} r="4" fill="#4F46E5" />
                <text
                  x={p.lx}
                  y={p.ly}
                  textAnchor="middle"
                  className="fill-[#111827] text-[9px] font-semibold"
                >
                  {p.stat.subject.split(' ')[0]} {p.stat.accuracy}%
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Time per subject & Weak Spot Action List */}
        <div className="lg:col-span-7 rs-card p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Time per subject vs JAMB pace
            </h2>
            <span className="text-xs text-[#4B5563] tabular-nums">Target: {JAMB_TARGET_SEC_PER_Q}s/q</span>
          </div>

          <div className="divide-y divide-[#E5E3DC]">
            {sortedByWeak.map((row) => {
              const slow = row.avgSec > JAMB_TARGET_SEC_PER_Q;
              return (
                <div key={row.subject} className="py-3.5 first:pt-1 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {row.subject}
                      </p>
                      <p className="text-xs text-[#4B5563] tabular-nums">
                        {row.accuracy}% accuracy · {row.avgSec}s/q ({slow ? 'above pace' : 'on pace'})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDrillSubject(row.subject)}
                      className="rs-focus min-h-[38px] px-3 rounded-lg border border-[#E5E3DC] bg-white text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF2FF] whitespace-nowrap"
                    >
                      Drill now
                    </button>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#ECEAE3] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        row.accuracy >= 70
                          ? 'bg-[#047857]'
                          : row.accuracy >= 45
                            ? 'bg-[#B45309]'
                            : 'bg-[#B91C1C]'
                      }`}
                      style={{ width: `${Math.max(4, row.accuracy)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Score History Chart + 1-Tap Parent Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rs-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Score history (scaled /400)
            </h2>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#4F46E5]">
              Avg {avgScore}/400
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto"
            role="img"
            aria-label="Line chart of recent CBT scores out of 400"
          >
            {[0, 100, 200, 300, 400].map((tick) => {
              const y = padY + (1 - tick / 400) * (chartH - padY * 2);
              return (
                <g key={tick}>
                  <line x1={padX} y1={y} x2={chartW - padX} y2={y} stroke="#ECEAE3" strokeWidth="1" />
                  <text
                    x={padX - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[#6B7280] font-mono text-[9px]"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}
            {linePath && (
              <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinejoin="round" />
            )}
            {linePts.map((p) => (
              <g key={p.att.id}>
                <circle cx={p.x} cy={p.y} r="4.5" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2.5" />
                <text
                  x={p.x}
                  y={p.y - 9}
                  textAnchor="middle"
                  className="fill-[#111827] font-mono text-[9px] font-semibold"
                >
                  {p.att.utmeScore}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* 1-Tap Shareable Weekly Parent Progress Summary */}
        <div className="lg:col-span-5 rounded-2xl bg-[#111827] text-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs text-white/65">Weekly Parent Progress Card</p>
            <h2 className="font-display text-xl font-bold">{profile.name}’s study summary</h2>
            <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="block text-white/60">Avg mock score</span>
                <span className="font-mono text-lg font-semibold tabular-nums">{avgScore}/400</span>
              </div>
              <div>
                <span className="block text-white/60">Study streak</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#84CC16]">{profile.streakDays} days</span>
              </div>
              <div>
                <span className="block text-white/60">Strongest</span>
                <span className="font-semibold">{strongest?.subject.split(' ')[0] ?? '—'}</span>
              </div>
              <div>
                <span className="block text-white/60">Needs focus</span>
                <span className="font-semibold text-[#BEF264]">{weakest?.subject.split(' ')[0] ?? '—'}</span>
              </div>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Target: {profile.targetCourse} at {profile.targetSchool}. {activeMistakes} trap(s) queued for 2-pass mastery review.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="rs-focus flex-1 min-h-[44px] px-4 rounded-lg bg-[#84CC16] text-[#111827] text-xs font-bold hover:bg-[#A3E635] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share summary</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rs-focus min-h-[44px] px-3.5 rounded-lg border border-white/25 text-white text-xs font-medium hover:bg-white/10 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#6EE7B7]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="rs-focus w-full min-h-[42px] px-4 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>Send via WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
