import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Play, Sparkles } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  ALL_SUBJECTS,
  COURSE_RULES,
  EXAM_TRACKS,
  NIGERIAN_SCHOOLS,
  validateSubjectCombination,
} from '../data/subjectRules';
import type { ExamTrack, SubjectName, UserProfile } from '../types/readyspace';

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile, startDiagnosticNow: boolean) => void;
  onCancel?: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(
    initialProfile.name === 'Candidate' ? '' : initialProfile.name,
  );
  const [track, setTrack] = useState<ExamTrack>(initialProfile.track);
  const [targetSchool, setTargetSchool] = useState(initialProfile.targetSchool);
  const [targetCourse, setTargetCourse] = useState(initialProfile.targetCourse);
  const [subjects, setSubjects] = useState<SubjectName[]>(initialProfile.subjects);

  const selectedTrack = EXAM_TRACKS.find((t) => t.id === track) ?? EXAM_TRACKS[0];
  const courseRule = COURSE_RULES.find((c) => c.course === targetCourse);
  const comboCheck = useMemo(
    () => validateSubjectCombination(targetCourse, subjects),
    [targetCourse, subjects],
  );

  const toggleSubject = (sub: SubjectName) => {
    setSubjects((prev) => {
      if (prev.includes(sub)) {
        // Keep Use of English locked only as a gentle suggestion, still allow changing
        return prev.filter((s) => s !== sub);
      }
      if (prev.length >= 4) {
        return [...prev.slice(0, 3), sub];
      }
      return [...prev, sub];
    });
  };

  const applyRecommendedCombo = () => {
    setSubjects([...comboCheck.recommended]);
  };

  const buildProfile = (): UserProfile => {
    const cleanName = name.trim() || 'Candidate';
    const refTag = cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'RS';
    return {
      ...initialProfile,
      name: cleanName,
      track,
      targetSchool,
      targetCourse,
      subjects: subjects.length === 4 ? subjects : comboCheck.recommended,
      examDateIso: selectedTrack.defaultExamDate,
      referralCode: `READY-${refTag}26`,
      onboardingComplete: true,
    };
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111827] px-4 py-6 sm:py-10 flex flex-col">
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col">
        {/* Top brand strip */}
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E5E3DC]">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-xl font-bold tracking-tight text-[#4F46E5]">
              ReadySpace
            </span>
            <span className="text-xs text-[#4B5563] tabular-nums">
              60-second setup · Step {step} of 3
            </span>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rs-focus min-h-[40px] px-3 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
            >
              Skip
            </button>
          )}
        </div>

        {/* Thin step progress line */}
        <div className="grid grid-cols-3 gap-2 pt-5 pb-6" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                idx <= step ? 'bg-[#4F46E5]' : 'bg-[#E5E3DC]'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Track & Candidate Name */}
        {step === 1 && (
          <div className="flex-1 flex flex-col">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Which exam are you preparing for?
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] max-w-prose">
              Your countdown, verified updates, and daily 5-minute drills adjust automatically to your track.
            </p>

            <div className="mt-6">
              <label
                htmlFor="candidate-name"
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                Your first name (used on your Parent Progress Card)
              </label>
              <input
                id="candidate-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kemi, Chidi, Amina"
                className="rs-focus w-full min-h-[48px] rounded-lg border border-[#E5E3DC] bg-white px-4 text-base text-[#111827] placeholder:text-[#6B7280]"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EXAM_TRACKS.map((item) => {
                const active = track === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrack(item.id)}
                    className={`rs-focus text-left rounded-xl p-4 border transition-colors duration-150 ${
                      active
                        ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                        : 'bg-white text-[#111827] border-[#E5E3DC] hover:border-[#4F46E5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-semibold">{item.label}</span>
                      {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#BEF264]" />}
                    </div>
                    <p
                      className={`mt-1.5 text-sm leading-snug ${
                        active ? 'text-white/85' : 'text-[#4B5563]'
                      }`}
                    >
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rs-focus inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] transition-colors"
              >
                <span>Choose School & Subjects</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Target School, Course & 4-Subject Builder */}
        {step === 2 && (
          <div className="flex-1 flex flex-col">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Build your 4-subject combination
            </h1>
            <p className="mt-2 text-sm text-[#4B5563]">
              We check every pick against JAMB and university requirements so you avoid costly disqualification.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="target-school"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Target Institution
                </label>
                <select
                  id="target-school"
                  value={targetSchool}
                  onChange={(e) => setTargetSchool(e.target.value)}
                  className="rs-focus w-full min-h-[48px] rounded-lg border border-[#E5E3DC] bg-white px-3 text-sm text-[#111827]"
                >
                  {NIGERIAN_SCHOOLS.map((school) => (
                    <option key={school} value={school}>
                      {school}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="target-course"
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  Target Course
                </label>
                <select
                  id="target-course"
                  value={targetCourse}
                  onChange={(e) => setTargetCourse(e.target.value)}
                  className="rs-focus w-full min-h-[48px] rounded-lg border border-[#E5E3DC] bg-white px-3 text-sm text-[#111827]"
                >
                  {COURSE_RULES.map((rule) => (
                    <option key={rule.course} value={rule.course}>
                      {rule.course}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {courseRule && (
              <p className="mt-2.5 text-xs text-[#4B5563]">
                {courseRule.faculty} · Typical target: {courseRule.cutOffHint} · {courseRule.note}
              </p>
            )}

            {/* Instant Mismatch Warning or Valid Notice */}
            <div
              role="status"
              className={`mt-5 rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                comboCheck.isValid
                  ? 'bg-[#D1FAE5]/60 border-[#047857]/30 text-[#064E3B]'
                  : 'bg-[#FEE2E2]/80 border-[#B91C1C]/40 text-[#7F1D1D]'
              }`}
            >
              <div className="flex items-start gap-3">
                {comboCheck.isValid ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-[#047857]" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-[#B91C1C]" />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {comboCheck.isValid
                      ? 'Subject combination verified'
                      : 'Subject-combination mismatch warning'}
                  </p>
                  <p className="text-xs mt-0.5 leading-relaxed">{comboCheck.message}</p>
                </div>
              </div>
              {!comboCheck.isValid && (
                <button
                  type="button"
                  onClick={applyRecommendedCombo}
                  className="rs-focus min-h-[40px] px-3.5 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#991B1B] transition-colors"
                >
                  Auto-fix subjects
                </button>
              )}
            </div>

            {/* Subject grid */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#111827]">
                  Select 4 subjects
                </span>
                <span className="text-xs font-mono tabular-nums text-[#4B5563]">
                  {subjects.length}/4 selected
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ALL_SUBJECTS.map((sub) => {
                  const active = subjects.includes(sub);
                  const isMissingRequired = comboCheck.missing.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => toggleSubject(sub)}
                      className={`rs-focus min-h-[48px] px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors duration-150 ${
                        active
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                          : isMissingRequired
                            ? 'bg-[#FEF3C7]/60 text-[#78350F] border-[#B45309]'
                            : 'bg-white text-[#111827] border-[#E5E3DC] hover:border-[#4F46E5]'
                      }`}
                    >
                      <span className="block truncate">{sub}</span>
                      {active ? (
                        <span className="block text-[11px] text-white/80 mt-0.5">Selected</span>
                      ) : isMissingRequired ? (
                        <span className="block text-[11px] text-[#B45309] mt-0.5">Required</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-auto pt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rs-focus inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-lg border border-[#E5E3DC] bg-white text-sm font-medium text-[#111827] hover:bg-[#FAF9F6]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={subjects.length !== 4}
                onClick={() => setStep(3)}
                className="rs-focus inline-flex items-center gap-2 min-h-[48px] px-6 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] disabled:opacity-45 transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: 5-Minute Diagnostic Starter */}
        {step === 3 && (
          <div className="flex-1 flex flex-col">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Ready for your 5-minute diagnostic?
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] max-w-prose">
              Five quick trap-first questions across your selected subjects calibrate your readiness meters and populate your Mistake Notebook immediately.
            </p>

            <div className="mt-6 rs-card p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B5563]">
                <span className="font-medium text-[#111827]">{selectedTrack.label}</span>
                <span aria-hidden="true">·</span>
                <span>{targetSchool}</span>
                <span aria-hidden="true">·</span>
                <span>{targetCourse}</span>
              </div>
              <div className="pt-3 border-t border-[#E5E3DC]">
                <p className="text-xs text-[#4B5563] mb-2">Your 4 exam subjects</p>
                <p className="text-sm font-semibold text-[#111827]">
                  {subjects.join(' · ')}
                </p>
              </div>
              <div className="pt-3 border-t border-[#E5E3DC] grid grid-cols-3 gap-4 text-left">
                <div>
                  <span className="block font-mono text-lg font-semibold tabular-nums text-[#4F46E5]">
                    5 qs
                  </span>
                  <span className="text-xs text-[#4B5563]">Diagnostic set</span>
                </div>
                <div>
                  <span className="block font-mono text-lg font-semibold tabular-nums text-[#4F46E5]">
                    5 min
                  </span>
                  <span className="text-xs text-[#4B5563]">Timed pace</span>
                </div>
                <div>
                  <span className="block font-mono text-lg font-semibold tabular-nums text-[#4F46E5]">
                    +60 XP
                  </span>
                  <span className="text-xs text-[#4B5563]">Starter bonus</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => onComplete(buildProfile(), true)}
                className="rs-focus flex-1 inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] transition-colors"
              >
                <Play className="h-4 w-4 shrink-0" />
                <span>Start 5-Min Diagnostic</span>
              </button>
              <button
                type="button"
                onClick={() => onComplete(buildProfile(), false)}
                className="rs-focus inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-lg border border-[#E5E3DC] bg-white text-sm font-medium text-[#111827] hover:bg-[#FAF9F6] transition-colors"
              >
                <span>Go to Dashboard</span>
              </button>
            </div>

            <div className="mt-auto pt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rs-focus inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Edit subjects</span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#4B5563]">
                <Sparkles className="h-3.5 w-3.5 text-[#B45309]" />
                <span>Offline-ready bank loaded</span>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
