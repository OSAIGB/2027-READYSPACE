import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getAllQuestions,
  getQuestionsBySubjects,
  getTopicsForSubject,
  reportQuestionError,
} from '../services/questionBank';
import type {
  ActiveCBTSession,
  CBTMode,
  ExamAttempt,
  OptionKey,
  Question,
  ReportedError,
  SubjectName,
  UserProfile,
} from '../types/readyspace';
import { CBTCalculator } from './CBTCalculator';

interface CBTSimulatorProps {
  profile: UserProfile;
  session: ActiveCBTSession | null;
  onStartSession: (mode: CBTMode, title: string, questions: Question[], durationSeconds: number) => void;
  onUpdateSession: (session: ActiveCBTSession) => void;
  onCompleteAttempt: (attempt: ExamAttempt, answeredQuestions: { q: Question; picked: OptionKey; correct: boolean }[]) => void;
  onExitSession: () => void;
  onOpenLibrary: () => void;
  onErrorReported?: () => void;
  initialSubject?: SubjectName;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CBTSimulator: React.FC<CBTSimulatorProps> = ({
  profile,
  session,
  onStartSession,
  onUpdateSession,
  onCompleteAttempt,
  onExitSession,
  onOpenLibrary,
  onErrorReported,
  initialSubject,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectName>(
    initialSubject && profile.subjects.includes(initialSubject)
      ? initialSubject
      : profile.subjects[0] ?? 'Use of English',
  );
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [showCalculator, setShowCalculator] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [completedResult, setCompletedResult] = useState<{
    attempt: ExamAttempt;
    review: { q: Question; picked?: OptionKey }[];
  } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportedError['reason']>('Wrong answer key');
  const [reportNote, setReportNote] = useState('');
  const [reportToast, setReportToast] = useState<string | null>(null);

  const sessionRef = useRef<ActiveCBTSession | null>(session);
  sessionRef.current = session;

  const questionMap = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of getAllQuestions()) map.set(q.id, q);
    return map;
  }, [session?.id]);

  const sessionQuestions = useMemo(() => {
    if (!session) return [];
    return session.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [session, questionMap]);

  const topics = useMemo(() => getTopicsForSubject(selectedSubject), [selectedSubject]);

  useEffect(() => {
    setSelectedTopic('All Topics');
  }, [selectedSubject]);

  const currentQuestion = session ? sessionQuestions[session.currentIndex] : undefined;
  const isInstantFeedbackMode =
    session && (session.mode === 'practice' || session.mode === 'topic' || session.mode === 'drill' || session.mode === 'diagnostic');

  const finalizeSession = useCallback(() => {
    const cur = sessionRef.current;
    if (!cur) return;

    const now = Date.now();
    const lastQId = cur.questionIds[cur.currentIndex];
    const lastDelta = Math.max(1, Math.round((now - cur.questionEnteredAt) / 1000));
    const perQSeconds = {
      ...cur.perQuestionSeconds,
      [lastQId]: (cur.perQuestionSeconds[lastQId] ?? 0) + lastDelta,
    };

    const qs = cur.questionIds
      .map((id) => questionMap.get(id))
      .filter((q): q is Question => Boolean(q));

    const perSubject: ExamAttempt['perSubject'] = {};
    let correctCount = 0;
    let totalSeconds = 0;
    const answeredOutcomes: { q: Question; picked: OptionKey; correct: boolean }[] = [];

    for (const q of qs) {
      const picked = cur.answers[q.id];
      const isCorrect = picked === q.correctOption;
      if (isCorrect) correctCount++;
      const qSec = Math.max(1, perQSeconds[q.id] ?? 1);
      totalSeconds += qSec;
      if (!perSubject[q.subject]) {
        perSubject[q.subject] = { total: 0, correct: 0, seconds: 0 };
      }
      perSubject[q.subject].total += 1;
      if (isCorrect) perSubject[q.subject].correct += 1;
      perSubject[q.subject].seconds += qSec;
      if (picked) {
        answeredOutcomes.push({ q, picked, correct: isCorrect });
      }
    }

    const utmeScore = qs.length > 0 ? Math.round((correctCount / qs.length) * 400) : 0;

    const attempt: ExamAttempt = {
      id: `att-${Date.now()}`,
      timestamp: new Date().toISOString(),
      mode: cur.mode,
      subjects: Array.from(new Set(qs.map((q) => q.subject))),
      totalQuestions: qs.length,
      correctCount,
      utmeScore,
      durationSeconds: totalSeconds,
      perSubject,
      answers: cur.answers,
      flaggedIds: cur.flaggedIds,
    };

    setCompletedResult({
      attempt,
      review: qs.map((q) => ({ q, picked: cur.answers[q.id] })),
    });
    setShowSubmitConfirm(false);
    setShowCalculator(false);
    onCompleteAttempt(attempt, answeredOutcomes);
  }, [onCompleteAttempt, questionMap]);

  // Countdown timer for timed sessions
  useEffect(() => {
    if (!session || session.totalDurationSeconds <= 0 || completedResult) return;

    const id = window.setInterval(() => {
      const cur = sessionRef.current;
      if (!cur) return;
      if (cur.remainingSeconds <= 1) {
        window.clearInterval(id);
        finalizeSession();
        return;
      }
      onUpdateSession({ ...cur, remainingSeconds: cur.remainingSeconds - 1 });
    }, 1000);

    return () => window.clearInterval(id);
  }, [session?.id, session?.totalDurationSeconds, completedResult, onUpdateSession, finalizeSession]);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const cur = sessionRef.current;
      if (!cur) return;
      const bounded = Math.max(0, Math.min(cur.questionIds.length - 1, nextIdx));
      if (bounded === cur.currentIndex) return;
      const now = Date.now();
      const prevQId = cur.questionIds[cur.currentIndex];
      const delta = Math.max(1, Math.round((now - cur.questionEnteredAt) / 1000));
      onUpdateSession({
        ...cur,
        currentIndex: bounded,
        perQuestionSeconds: {
          ...cur.perQuestionSeconds,
          [prevQId]: (cur.perQuestionSeconds[prevQId] ?? 0) + delta,
        },
        questionEnteredAt: now,
      });
    },
    [onUpdateSession],
  );

  const selectOption = useCallback(
    (opt: OptionKey) => {
      const cur = sessionRef.current;
      if (!cur) return;
      const qId = cur.questionIds[cur.currentIndex];
      // Lock choice after answering in instant-feedback modes so students read the trap breakdown
      if (
        (cur.mode === 'practice' || cur.mode === 'topic' || cur.mode === 'drill' || cur.mode === 'diagnostic') &&
        cur.answers[qId]
      ) {
        return;
      }
      onUpdateSession({
        ...cur,
        answers: { ...cur.answers, [qId]: opt },
      });
    },
    [onUpdateSession],
  );

  const toggleFlag = useCallback(() => {
    const cur = sessionRef.current;
    if (!cur) return;
    const qId = cur.questionIds[cur.currentIndex];
    const exists = cur.flaggedIds.includes(qId);
    onUpdateSession({
      ...cur,
      flaggedIds: exists
        ? cur.flaggedIds.filter((x) => x !== qId)
        : [...cur.flaggedIds, qId],
    });
  }, [onUpdateSession]);

  // Keyboard shortcuts: A/B/C/D, N/P, F (flag), C (calculator)
  useEffect(() => {
    if (!session || completedResult) return;
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key)) {
        if (key === 'C' && e.shiftKey) return;
        e.preventDefault();
        selectOption(key as OptionKey);
      } else if (key === 'N' || e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(session.currentIndex + 1);
      } else if (key === 'P' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(session.currentIndex - 1);
      } else if (key === 'F') {
        e.preventDefault();
        toggleFlag();
      } else if (key === 'K') {
        e.preventDefault();
        setShowCalculator((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [session, completedResult, selectOption, goToIndex, toggleFlag]);

  const handleSubmitErrorReport = () => {
    if (!currentQuestion) return;
    reportQuestionError(currentQuestion, reportReason, reportNote);
    setReportOpen(false);
    setReportNote('');
    setReportToast('Reported to Admin queue for editorial check.');
    onErrorReported?.();
    window.setTimeout(() => setReportToast(null), 3000);
  };

  // --- RESULT SCREEN ---
  if (completedResult) {
    const { attempt, review } = completedResult;
    const pct = Math.round((attempt.correctCount / Math.max(1, attempt.totalQuestions)) * 100);
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#4F46E5] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs text-white/75">
              {attempt.mode === 'weekly_challenge' ? 'Weekly Challenge submitted' : 'Session complete'} ·{' '}
              {formatClock(attempt.durationSeconds)} elapsed
            </p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tabular-nums">
              {attempt.utmeScore} / 400
            </h1>
            <p className="mt-1 text-sm text-white/85 tabular-nums">
              {attempt.correctCount} of {attempt.totalQuestions} correct ({pct}% accuracy)
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCompletedResult(null);
                onOpenLibrary();
              }}
              className="rs-focus min-h-[46px] px-5 rounded-lg bg-white text-[#4F46E5] text-sm font-semibold hover:bg-[#EEF2FF] inline-flex items-center gap-2"
            >
              <BookOpen className="h-4 w-4" />
              <span>Review Mistakes</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCompletedResult(null);
                onExitSession();
              }}
              className="rs-focus min-h-[46px] px-4 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 inline-flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New Session</span>
            </button>
          </div>
        </div>

        {/* Per-subject summary */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(attempt.perSubject).map(([subj, stat]) => {
            const acc = Math.round((stat.correct / Math.max(1, stat.total)) * 100);
            const avgSec = Math.round(stat.seconds / Math.max(1, stat.total));
            return (
              <div key={subj} className="rs-card p-4">
                <p className="text-xs font-medium text-[#4B5563] truncate">{subj}</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
                  {acc}%
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563] tabular-nums">
                  {stat.correct}/{stat.total} · {avgSec}s/q
                </p>
              </div>
            );
          })}
        </section>

        {/* Full Why You Missed It review list */}
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#111827]">
            Trap-by-trap breakdown
          </h2>
          <div className="space-y-3">
            {review.map(({ q, picked }, idx) => {
              const isCorrect = picked === q.correctOption;
              return (
                <div key={q.id} className="rs-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
                    <span>
                      Q{idx + 1} · {q.subject} · {q.topic}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Correct ({q.correctOption})</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>
                            Picked {picked ?? 'None'} · Answer {q.correctOption}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#111827]">{q.stem}</p>
                  <p className="mt-1.5 text-xs text-[#4F46E5] font-medium">
                    Right answer: {q.correctOption}. {q.options[q.correctOption]}
                  </p>
                  <div className="mt-3 rounded-lg bg-[#FAF9F6] border border-[#E5E3DC] p-3 text-xs space-y-1.5">
                    <p className="text-[#92400E] font-semibold">
                      Common trap ({q.trapType}):{' '}
                      <span className="font-normal text-[#111827]">{q.commonTrap}</span>
                    </p>
                    <p className="text-[#4B5563] leading-relaxed">{q.explanation}</p>
                    <p className="text-[#4F46E5] font-medium">Rule: {q.ruleOfThumb}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // --- LAUNCHER SCREEN (NO ACTIVE SESSION) ---
  if (!session) {
    const startPractice = () => {
      const qs = getQuestionsBySubjects(profile.subjects, { shuffle: true, limit: 8 });
      onStartSession('practice', 'Practice Mode · Mixed Combo', qs, 0);
    };

    const startTopicFocus = () => {
      const qs = getQuestionsBySubjects([selectedSubject], {
        topic: selectedTopic,
        shuffle: true,
      });
      onStartSession(
        'topic',
        `${selectedSubject} · ${selectedTopic}`,
        qs.length > 0 ? qs : getQuestionsBySubjects([selectedSubject]),
        0,
      );
    };

    const startRealExam = () => {
      const qs = getQuestionsBySubjects(profile.subjects, { shuffle: true, limit: 16 });
      onStartSession('exam', 'Real Exam Mode · Timed UTME Mock', qs, qs.length * 45);
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            CBT Exam Simulator
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563] max-w-2xl">
            Low-data offline simulator with keyboard shortcuts (<span className="font-mono text-xs">A/B/C/D</span>,{' '}
            <span className="font-mono text-xs">N/P</span>, <span className="font-mono text-xs">F</span> flag,{' '}
            <span className="font-mono text-xs">K</span> calculator) and automatic local save.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {/* Practice Mode */}
          <div className="rs-card p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#4F46E5]">Untimed · Instant feedback</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#111827]">
                Practice Mode
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                See the right answer and trap breakdown the moment you pick an option. Missed items auto-save to your Mistake Notebook.
              </p>
            </div>
            <button
              type="button"
              onClick={startPractice}
              className="rs-focus mt-6 w-full min-h-[46px] rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="h-4 w-4" />
              <span>Start Practice (8 qs)</span>
            </button>
          </div>

          {/* Topic Focus Mode */}
          <div className="rs-card p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#B45309]">Targeted drill</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#111827]">
                Topic Focus Mode
              </h2>
              <div className="mt-3 space-y-2.5">
                <div>
                  <label htmlFor="cbt-subject" className="block text-xs font-medium text-[#4B5563] mb-1">
                    Subject
                  </label>
                  <select
                    id="cbt-subject"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value as SubjectName)}
                    className="rs-focus w-full min-h-[42px] rounded-lg border border-[#E5E3DC] bg-white px-3 text-sm text-[#111827]"
                  >
                    {profile.subjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cbt-topic" className="block text-xs font-medium text-[#4B5563] mb-1">
                    Topic
                  </label>
                  <select
                    id="cbt-topic"
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="rs-focus w-full min-h-[42px] rounded-lg border border-[#E5E3DC] bg-white px-3 text-sm text-[#111827]"
                  >
                    <option value="All Topics">All Topics</option>
                    {topics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={startTopicFocus}
              className="rs-focus mt-6 w-full min-h-[46px] rounded-lg border border-[#4F46E5] bg-white text-[#4F46E5] text-sm font-semibold hover:bg-[#EEF2FF] transition-colors"
            >
              Launch Topic Focus
            </button>
          </div>

          {/* Real Exam Mode */}
          <div className="rs-card p-6 border-[#4F46E5]/40 bg-[#EEF2FF]/35 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#4F46E5]">Timed · Exam conditions</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#111827]">
                Real Exam Mode
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                Strict countdown timer, calculator, question palette, and flag-for-review. Answers reveal only after you submit.
              </p>
              <p className="mt-3 text-xs text-[#4B5563] tabular-nums">
                4 subjects · 16 questions · 12:00 timer · Scaled /400
              </p>
            </div>
            <button
              type="button"
              onClick={startRealExam}
              className="rs-focus mt-6 w-full min-h-[46px] rounded-lg bg-[#111827] text-white text-sm font-semibold hover:bg-[#4F46E5] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Clock className="h-4 w-4" />
              <span>Start Real Exam</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ACTIVE EXAM RUNNER ---
  if (!currentQuestion) return null;

  const picked = session.answers[currentQuestion.id];
  const isFlagged = session.flaggedIds.includes(currentQuestion.id);
  const showInstantResult = Boolean(isInstantFeedbackMode && picked);
  const answeredCount = Object.keys(session.answers).length;
  const lowTime = session.totalDurationSeconds > 0 && session.remainingSeconds < 60;

  return (
    <div className="space-y-4">
      {/* Compact CBT Header */}
      <div className="rs-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#4B5563] truncate">{session.title}</p>
          <p className="text-sm font-semibold text-[#111827] tabular-nums">
            Question {session.currentIndex + 1} of {sessionQuestions.length} · {answeredCount} answered
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {session.totalDurationSeconds > 0 && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-semibold tabular-nums ${
                lowTime ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#FAF9F6] text-[#111827]'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>{formatClock(session.remainingSeconds)}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowCalculator((v) => !v)}
            aria-label="Toggle calculator"
            className={`rs-focus min-h-[40px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              showCalculator
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#111827] border-[#E5E3DC] hover:bg-[#FAF9F6]'
            }`}
          >
            <Calculator className="h-4 w-4" />
            <span className="hidden sm:inline">Calc</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="rs-focus min-h-[40px] px-3.5 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] inline-flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Submit</span>
          </button>
        </div>
      </div>

      {reportToast && (
        <div role="status" className="rounded-lg bg-[#4F46E5] text-white px-4 py-2 text-xs font-medium">
          {reportToast}
        </div>
      )}

      {/* Main Split: Question Stage + Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 rs-card p-5 sm:p-7 space-y-5">
          {/* Unboxed metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
            <span>
              {currentQuestion.subject} · {currentQuestion.topic} · {currentQuestion.source} {currentQuestion.year}
            </span>
            <button
              type="button"
              onClick={toggleFlag}
              className={`rs-focus min-h-[34px] px-2.5 rounded-md inline-flex items-center gap-1.5 font-medium transition-colors ${
                isFlagged
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'text-[#4B5563] hover:bg-[#FAF9F6]'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
            </button>
          </div>

          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-[#111827]">
            {currentQuestion.stem}
          </h2>

          {/* A / B / C / D Options */}
          <div className="space-y-2.5">
            {OPTION_KEYS.map((opt) => {
              const isSelected = picked === opt;
              const isCorrectOption = opt === currentQuestion.correctOption;
              let style =
                'bg-white border-[#E5E3DC] text-[#111827] hover:border-[#4F46E5] hover:bg-[#FAF9F6]';
              if (showInstantResult) {
                if (isCorrectOption) {
                  style = 'bg-[#D1FAE5]/70 border-[#047857] text-[#064E3B]';
                } else if (isSelected && !isCorrectOption) {
                  style = 'bg-[#FEE2E2]/80 border-[#B91C1C] text-[#7F1D1D]';
                } else {
                  style = 'bg-white border-[#E5E3DC] text-[#4B5563] opacity-75';
                }
              } else if (isSelected) {
                style = 'bg-[#4F46E5] border-[#4F46E5] text-white';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectOption(opt)}
                  className={`rs-focus w-full min-h-[54px] px-4 py-3 rounded-xl border text-left flex items-center gap-3.5 transition-colors duration-150 ${style}`}
                >
                  <span
                    className={`font-mono text-sm font-semibold w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                      showInstantResult && isCorrectOption
                        ? 'bg-[#047857] text-white'
                        : showInstantResult && isSelected && !isCorrectOption
                          ? 'bg-[#B91C1C] text-white'
                          : !showInstantResult && isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-[#FAF9F6] text-[#111827]'
                    }`}
                  >
                    {opt}
                  </span>
                  <span className="text-sm sm:text-base flex-1 leading-snug">
                    {currentQuestion.options[opt]}
                  </span>
                  {showInstantResult && isCorrectOption && (
                    <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0" />
                  )}
                  {showInstantResult && isSelected && !isCorrectOption && (
                    <XCircle className="h-5 w-5 text-[#B91C1C] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Why You Missed It Remediation (Practice / Drill / Diagnostic) */}
          {showInstantResult && (
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E3DC] p-4 space-y-2">
              <p
                className={`text-sm font-semibold ${
                  picked === currentQuestion.correctOption ? 'text-[#047857]' : 'text-[#B91C1C]'
                }`}
              >
                {picked === currentQuestion.correctOption
                  ? 'Correct — you avoided the trap.'
                  : `Missed it — Answer is ${currentQuestion.correctOption}.`}
              </p>
              <p className="text-xs leading-relaxed text-[#111827]">
                <strong className="text-[#92400E]">Common trap ({currentQuestion.trapType}):</strong>{' '}
                {currentQuestion.commonTrap}
              </p>
              <p className="text-xs leading-relaxed text-[#4B5563]">
                {currentQuestion.explanation}
              </p>
              <p className="text-xs font-semibold text-[#4F46E5]">
                Rule of thumb: {currentQuestion.ruleOfThumb}
              </p>
            </div>
          )}

          {/* Bottom Navigation Bar */}
          <div className="pt-4 border-t border-[#E5E3DC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={session.currentIndex === 0}
                onClick={() => goToIndex(session.currentIndex - 1)}
                className="rs-focus min-h-[44px] px-4 rounded-lg border border-[#E5E3DC] bg-white text-sm font-medium text-[#111827] hover:bg-[#FAF9F6] disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>
              {session.currentIndex < sessionQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToIndex(session.currentIndex + 1)}
                  className="rs-focus min-h-[44px] px-5 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] inline-flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSubmitConfirm(true)}
                  className="rs-focus min-h-[44px] px-5 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
                >
                  Finish & Score
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="rs-focus min-h-[40px] px-2.5 text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] inline-flex items-center gap-1.5"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Report error</span>
            </button>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <aside className="lg:col-span-4 rs-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111827]">Question navigator</h3>
            <span className="text-xs text-[#4B5563] tabular-nums">
              {answeredCount}/{sessionQuestions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
            {sessionQuestions.map((q, idx) => {
              const answered = Boolean(session.answers[q.id]);
              const flagged = session.flaggedIds.includes(q.id);
              const isCurrent = idx === session.currentIndex;
              let cls = 'bg-white border-[#E5E3DC] text-[#111827]';
              if (flagged) {
                cls = 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]';
              } else if (answered) {
                cls = 'bg-[#4F46E5] border-[#4F46E5] text-white';
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  aria-label={`Question ${idx + 1}${flagged ? ', flagged' : answered ? ', answered' : ''}`}
                  className={`rs-focus min-h-[42px] rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${cls} ${
                    isCurrent ? 'ring-2 ring-offset-2 ring-[#4F46E5]' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E5E3DC] text-[11px] text-[#4B5563] space-y-1.5">
            <p>Auto-saved offline after every tap.</p>
            <p className="hidden sm:block">
              Keys: <span className="font-mono">A–D</span> pick · <span className="font-mono">N/P</span> nav ·{' '}
              <span className="font-mono">F</span> flag · <span className="font-mono">K</span> calc
            </p>
          </div>
          <button
            type="button"
            onClick={onExitSession}
            className="rs-focus w-full min-h-[40px] rounded-lg border border-[#E5E3DC] text-xs font-medium text-[#4B5563] hover:text-[#111827] hover:bg-[#FAF9F6]"
          >
            Save & exit to modes
          </button>
        </aside>
      </div>

      {showCalculator && <CBTCalculator onClose={() => setShowCalculator(false)} />}

      {/* Submit confirmation modal */}
      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl">
            <h3 className="font-display text-xl font-bold text-[#111827]">
              Submit this session?
            </h3>
            <p className="mt-2 text-sm text-[#4B5563] tabular-nums">
              You answered <strong>{answeredCount}</strong> of{' '}
              <strong>{sessionQuestions.length}</strong> questions.{' '}
              {session.flaggedIds.length > 0
                ? `${session.flaggedIds.length} question(s) are still flagged for review.`
                : 'No questions flagged.'}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="rs-focus flex-1 min-h-[44px] rounded-lg border border-[#E5E3DC] text-sm font-medium text-[#111827] hover:bg-[#FAF9F6]"
              >
                Keep working
              </button>
              <button
                type="button"
                onClick={finalizeSession}
                className="rs-focus flex-1 min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
              >
                Submit & score
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Error Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#111827]">
              Report question error
            </h3>
            <div>
              <label htmlFor="report-reason" className="block text-xs font-medium text-[#4B5563] mb-1">
                Issue type
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportedError['reason'])}
                className="rs-focus w-full min-h-[42px] rounded-lg border border-[#E5E3DC] px-3 text-sm"
              >
                <option value="Wrong answer key">Wrong answer key</option>
                <option value="Typo or formatting">Typo or formatting</option>
                <option value="Unclear explanation">Unclear explanation</option>
                <option value="Out of syllabus">Out of syllabus</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-note" className="block text-xs font-medium text-[#4B5563] mb-1">
                Short note (optional)
              </label>
              <textarea
                id="report-note"
                rows={3}
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="Tell our editors what looks wrong..."
                className="rs-focus w-full rounded-lg border border-[#E5E3DC] p-3 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rs-focus flex-1 min-h-[44px] rounded-lg border border-[#E5E3DC] text-sm font-medium text-[#111827]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitErrorReport}
                className="rs-focus flex-1 min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-sm font-semibold"
              >
                Send report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
