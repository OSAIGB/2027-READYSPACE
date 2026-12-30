import {
  CheckCircle2,
  Circle,
  PlayCircle,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CHEAT_SHEETS, SYLLABUS_TOPICS } from '../data/subjectRules';
import { getQuestionById } from '../services/questionBank';
import type {
  MistakeRecord,
  OptionKey,
  Question,
  SubjectName,
  UserProfile,
} from '../types/readyspace';

interface RemediationLibraryProps {
  profile: UserProfile;
  mistakes: MistakeRecord[];
  syllabusChecked: Record<string, boolean>;
  onToggleSyllabus: (key: string) => void;
  onRetestOutcome: (question: Question, picked: OptionKey, isCorrect: boolean) => void;
}

type LibrarySubTab = 'mistakes' | 'cheatsheets' | 'syllabus';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const RemediationLibrary: React.FC<RemediationLibraryProps> = ({
  profile,
  mistakes,
  syllabusChecked,
  onToggleSyllabus,
  onRetestOutcome,
}) => {
  const [tab, setTab] = useState<LibrarySubTab>('mistakes');
  const [sheetSubject, setSheetSubject] = useState<SubjectName>(
    profile.subjects[0] ?? 'Use of English',
  );
  const [syllabusSubject, setSyllabusSubject] = useState<SubjectName>(
    profile.subjects[0] ?? 'Use of English',
  );
  const [retestQuestion, setRetestQuestion] = useState<Question | null>(null);
  const [retestPicked, setRetestPicked] = useState<OptionKey | null>(null);
  const [showCleared, setShowCleared] = useState(false);

  const visibleMistakes = useMemo(() => {
    return mistakes
      .filter((m) => (showCleared ? m.cleared : !m.cleared))
      .map((m) => ({ record: m, question: getQuestionById(m.questionId) }))
      .filter((row): row is { record: MistakeRecord; question: Question } => Boolean(row.question));
  }, [mistakes, showCleared]);

  const activeCount = mistakes.filter((m) => !m.cleared).length;
  const clearedCount = mistakes.filter((m) => m.cleared).length;

  const activeSheet = CHEAT_SHEETS.find((s) => s.subject === sheetSubject);
  const syllabusList = SYLLABUS_TOPICS[syllabusSubject] ?? [];
  const checkedInSubject = syllabusList.filter(
    (topic) => syllabusChecked[`${syllabusSubject}::${topic}`],
  ).length;
  const syllabusPct = syllabusList.length
    ? Math.round((checkedInSubject / syllabusList.length) * 100)
    : 0;

  const handlePickRetest = (opt: OptionKey) => {
    if (!retestQuestion || retestPicked) return;
    setRetestPicked(opt);
    onRetestOutcome(retestQuestion, opt, opt === retestQuestion.correctOption);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Remediation & Library
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Every missed trap stays in your notebook until you pass it twice in a row.
          </p>
        </div>

        {/* Segmented filter tabs */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#ECEAE3] self-start sm:self-auto"
          role="tablist"
        >
          {(
            [
              { id: 'mistakes', label: `Mistakes (${activeCount})` },
              { id: 'cheatsheets', label: 'Cheat Sheets' },
              { id: 'syllabus', label: 'Syllabus' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rs-focus min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* --- MISTAKE NOTEBOOK --- */}
      {tab === 'mistakes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCleared(false)}
                className={`rs-focus min-h-[36px] px-3 rounded-lg text-xs font-medium border transition-colors ${
                  !showCleared
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#4B5563] border-[#E5E3DC]'
                }`}
              >
                Active ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setShowCleared(true)}
                className={`rs-focus min-h-[36px] px-3 rounded-lg text-xs font-medium border transition-colors ${
                  showCleared
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#4B5563] border-[#E5E3DC]'
                }`}
              >
                Cleared ({clearedCount})
              </button>
            </div>
            <span className="text-xs text-[#4B5563]">Rule: Pass 2× to clear</span>
          </div>

          {visibleMistakes.length === 0 ? (
            <div className="rs-card p-10 text-center">
              <p className="font-display text-lg font-bold text-[#111827]">
                {showCleared ? 'No cleared traps yet' : 'Your Mistake Notebook is clear'}
              </p>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                {showCleared
                  ? 'Retest active mistakes twice without missing to archive them here.'
                  : 'Keep drilling in the CBT Simulator — any trap you miss lands right here for review.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {visibleMistakes.map(({ record, question }) => (
                <article key={record.questionId} className="rs-card p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563]">
                      <span className="truncate">
                        {question.subject} · {question.topic}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#4F46E5] shrink-0">
                        {record.cleared ? 'CLEARED 2/2' : `PASS ${record.consecutivePasses}/2`}
                      </span>
                    </div>

                    <h2 className="text-sm sm:text-base font-semibold text-[#111827] leading-snug">
                      {question.stem}
                    </h2>

                    {/* Why You Missed It Breakdown */}
                    <div className="rounded-lg bg-[#FAF9F6] border border-[#E5E3DC] p-3.5 text-xs space-y-1.5">
                      <p className="font-semibold text-[#047857]">
                        Right answer: {question.correctOption}. {question.options[question.correctOption]}
                      </p>
                      <p className="text-[#92400E]">
                        <strong>Common trap ({question.trapType}):</strong> {question.commonTrap}
                      </p>
                      <p className="text-[#4B5563] leading-relaxed">{question.explanation}</p>
                      <p className="font-medium text-[#4F46E5]">Rule: {question.ruleOfThumb}</p>
                    </div>

                    {/* Embedded micro-lesson slot */}
                    {question.microLesson && (
                      <div className="rounded-lg border border-dashed border-[#D1CFC7] bg-white p-3 flex items-start gap-3">
                        <PlayCircle className="h-5 w-5 text-[#4F46E5] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111827]">
                            {question.microLesson.title} · {question.microLesson.durationSec}s
                          </p>
                          <p className="mt-0.5 text-xs text-[#4B5563] leading-relaxed">
                            {question.microLesson.summary}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#4B5563] tabular-nums">
                      Missed {record.wrongCount}×
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRetestQuestion(question);
                        setRetestPicked(null);
                      }}
                      className="rs-focus min-h-[40px] px-4 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{record.cleared ? 'Practice again' : 'Retest to clear'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- FORMULA & CHEAT SHEETS --- */}
      {tab === 'cheatsheets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHEAT_SHEETS.map((sheet) => {
              const active = sheet.subject === sheetSubject;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => setSheetSubject(sheet.subject)}
                  className={`rs-focus min-h-[40px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#111827] border-[#E5E3DC] hover:border-[#4F46E5]'
                  }`}
                >
                  {sheet.subject}
                </button>
              );
            })}
          </div>

          {activeSheet && (
            <div className="rs-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E3DC] flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  {activeSheet.subject}: {activeSheet.title}
                </h2>
                <span className="text-xs text-[#4B5563]">Cached offline</span>
              </div>
              <div className="divide-y divide-[#E5E3DC]">
                {activeSheet.points.map((pt) => (
                  <div key={pt.label} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline">
                    <div className="md:col-span-3 text-sm font-semibold text-[#111827]">
                      {pt.label}
                    </div>
                    <div className="md:col-span-5 font-mono text-sm text-[#4F46E5] bg-[#FAF9F6] rounded-lg px-3 py-2 border border-[#E5E3DC]">
                      {pt.formulaOrRule}
                    </div>
                    <div className="md:col-span-4 text-xs leading-relaxed text-[#4B5563]">
                      <strong className="text-[#92400E]">Trap note:</strong> {pt.trapNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- SYLLABUS CHECKLIST --- */}
      {tab === 'syllabus' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {profile.subjects.map((sub) => {
              const active = sub === syllabusSubject;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSyllabusSubject(sub)}
                  className={`rs-focus min-h-[40px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#111827] border-[#E5E3DC] hover:border-[#4F46E5]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>

          <div className="rs-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E3DC] space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#111827]">
                  {syllabusSubject} syllabus tracker
                </h2>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#4F46E5]">
                  {checkedInSubject}/{syllabusList.length} ({syllabusPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#ECEAE3] overflow-hidden">
                <div
                  className="h-full bg-[#4F46E5] transition-all duration-200"
                  style={{ width: `${syllabusPct}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-[#E5E3DC]">
              {syllabusList.map((topic) => {
                const key = `${syllabusSubject}::${topic}`;
                const done = Boolean(syllabusChecked[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleSyllabus(key)}
                    className="rs-focus w-full min-h-[56px] px-5 py-3 flex items-center gap-3.5 text-left hover:bg-[#FAF9F6] transition-colors"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-[#9CA3AF] shrink-0" />
                    )}
                    <span
                      className={`text-sm font-medium ${
                        done ? 'text-[#4B5563] line-through' : 'text-[#111827]'
                      }`}
                    >
                      {topic}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- RETEST MODAL --- */}
      {retestQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#4B5563]">
                  Mistake Retest · {retestQuestion.subject}
                </p>
                <h3 className="mt-1 text-base font-semibold text-[#111827] leading-snug">
                  {retestQuestion.stem}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRetestQuestion(null)}
                aria-label="Close retest"
                className="rs-focus min-h-[38px] min-w-[38px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#FAF9F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {OPTION_KEYS.map((opt) => {
                const selected = retestPicked === opt;
                const isRight = opt === retestQuestion.correctOption;
                let cls = 'bg-white border-[#E5E3DC] text-[#111827] hover:border-[#4F46E5]';
                if (retestPicked) {
                  if (isRight) cls = 'bg-[#D1FAE5]/70 border-[#047857] text-[#064E3B]';
                  else if (selected) cls = 'bg-[#FEE2E2]/80 border-[#B91C1C] text-[#7F1D1D]';
                  else cls = 'bg-white border-[#E5E3DC] text-[#4B5563] opacity-70';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePickRetest(opt)}
                    className={`rs-focus w-full min-h-[48px] px-3.5 py-2.5 rounded-lg border text-left flex items-center gap-3 text-sm ${cls}`}
                  >
                    <span className="font-mono font-semibold w-5 shrink-0">{opt}.</span>
                    <span className="flex-1">{retestQuestion.options[opt]}</span>
                    {retestPicked && isRight && <CheckCircle2 className="h-4 w-4 text-[#047857] shrink-0" />}
                    {retestPicked && selected && !isRight && <XCircle className="h-4 w-4 text-[#B91C1C] shrink-0" />}
                  </button>
                );
              })}
            </div>

            {retestPicked && (
              <div className="rounded-lg bg-[#FAF9F6] border border-[#E5E3DC] p-3 text-xs space-y-1">
                <p
                  className={`font-semibold ${
                    retestPicked === retestQuestion.correctOption
                      ? 'text-[#047857]'
                      : 'text-[#B91C1C]'
                  }`}
                >
                  {retestPicked === retestQuestion.correctOption
                    ? 'Passed! Progress toward 2/2 clearing saved.'
                    : 'Not yet — pass counter reset to 0/2. Review the rule below.'}
                </p>
                <p className="text-[#4B5563]">{retestQuestion.ruleOfThumb}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setRetestQuestion(null)}
              className="rs-focus w-full min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
