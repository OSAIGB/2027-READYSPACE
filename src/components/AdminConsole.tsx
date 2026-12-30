import { CheckCircle2, Lock, Upload } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  getAllQuestions,
  getReportedErrors,
  importQuestionsFromText,
  resolveErrorReport,
  updateQuestionTrapMeta,
} from '../services/questionBank';
import type { ExamAttempt, Question, ReportedError } from '../types/readyspace';

interface AdminConsoleProps {
  attempts: ExamAttempt[];
  onDataChanged: () => void;
}

const DEMO_PIN = '2026';

const SAMPLE_JSON = `[
  {
    "subject": "Physics",
    "topic": "Waves & Sound",
    "year": "2026",
    "source": "JAMB",
    "difficulty": "medium",
    "stem": "Which wave property determines the pitch of a musical note?",
    "options": { "A": "Amplitude", "B": "Frequency", "C": "Intensity", "D": "Timbre" },
    "correctOption": "B",
    "trapType": "Loudness vs Pitch Swap",
    "commonTrap": "Amplitude controls loudness, while frequency controls pitch.",
    "explanation": "Higher frequency vibrations produce higher-pitched notes.",
    "ruleOfThumb": "Pitch = Frequency · Loudness = Amplitude.",
    "isTrapDrill": true
  }
]`;

const SAMPLE_CSV = `subject,topic,year,stem,a,b,c,d,correctOption,trapType,commonTrap,explanation,ruleOfThumb
Economics,Market Structures,2026,A single seller with no close substitutes operates in a?,Monopoly,Oligopoly,Duopoly,Monopsony,A,Monopsony Swap,Monopsony means single buyer not seller.,Monopoly is a single seller controlling supply.,Monopoly = 1 seller; Monopsony = 1 buyer.`;

export const AdminConsole: React.FC<AdminConsoleProps> = ({ attempts, onDataChanged }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState<'import' | 'traps' | 'reports'>('import');
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [rawImport, setRawImport] = useState(SAMPLE_JSON);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const [refreshTick, setRefreshTick] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [trapDraft, setTrapDraft] = useState({
    trapType: '',
    commonTrap: '',
    ruleOfThumb: '',
    explanation: '',
    isTrapDrill: false,
  });

  const questions = useMemo(() => getAllQuestions(), [refreshTick]);
  const reports = useMemo<ReportedError[]>(() => getReportedErrors(), [refreshTick]);
  const openReports = reports.filter((r) => r.status === 'open').length;
  const trapCount = questions.filter((q) => q.isTrapDrill).length;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === DEMO_PIN) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Use demo PIN 2026.');
    }
  };

  const handleRunImport = () => {
    const res = importQuestionsFromText(rawImport, format);
    setImportFeedback(`Imported ${res.added} question(s), skipped ${res.skipped}.`);
    setImportErrors(res.errors);
    setRefreshTick((t) => t + 1);
    onDataChanged();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    setFormat(isCsv ? 'csv' : 'json');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawImport(reader.result);
    };
    reader.readAsText(file);
  };

  const startEditTrap = (q: Question) => {
    setEditingId(q.id);
    setTrapDraft({
      trapType: q.trapType,
      commonTrap: q.commonTrap,
      ruleOfThumb: q.ruleOfThumb,
      explanation: q.explanation,
      isTrapDrill: Boolean(q.isTrapDrill),
    });
  };

  const saveTrapEdit = () => {
    if (!editingId) return;
    updateQuestionTrapMeta(editingId, trapDraft);
    setEditingId(null);
    setRefreshTick((t) => t + 1);
    onDataChanged();
  };

  const handleResolveReport = (id: string) => {
    resolveErrorReport(id);
    setRefreshTick((t) => t + 1);
  };

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto py-8">
        <form onSubmit={handleUnlock} className="rs-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#4F46E5]">
            <Lock className="h-5 w-5" />
            <h1 className="font-display text-xl font-bold text-[#111827]">
              Gated Admin Console
            </h1>
          </div>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            In production, protect this view with Firebase Auth custom claims (
            <span className="font-mono text-xs">role === &apos;admin&apos;</span>). Enter the local preview PIN{' '}
            <span className="font-mono font-semibold text-[#111827]">2026</span> to unlock.
          </p>
          <div>
            <label htmlFor="admin-pin" className="block text-xs font-medium text-[#4B5563] mb-1">
              Admin PIN
            </label>
            <input
              id="admin-pin"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter 4-digit PIN"
              className="rs-focus w-full min-h-[46px] rounded-lg border border-[#E5E3DC] px-4 font-mono text-base"
            />
            {pinError && <p className="mt-1.5 text-xs text-[#B91C1C]">{pinError}</p>}
          </div>
          <button
            type="submit"
            className="rs-focus w-full min-h-[46px] rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
          >
            Unlock Console
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Admin Content Console
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Import questions into the local bank, tag exam traps, and resolve candidate error reports.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="rs-focus min-h-[40px] px-3.5 rounded-lg border border-[#E5E3DC] bg-white text-xs font-medium text-[#4B5563] self-start sm:self-auto"
        >
          Lock view
        </button>
      </div>

      {/* Basic metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rs-card p-4">
          <p className="text-xs text-[#4B5563]">Total questions</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
            {questions.length}
          </p>
        </div>
        <div className="rs-card p-4">
          <p className="text-xs text-[#4B5563]">Trap-drill tagged</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#4F46E5]">
            {trapCount}
          </p>
        </div>
        <div className="rs-card p-4">
          <p className="text-xs text-[#4B5563]">Open error reports</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">
            {openReports}
          </p>
        </div>
        <div className="rs-card p-4">
          <p className="text-xs text-[#4B5563]">Local CBT attempts</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
            {attempts.length}
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEAE3]" role="tablist">
        {(
          [
            { id: 'import', label: 'CSV / JSON Import' },
            { id: 'traps', label: 'Trap Tagging' },
            { id: 'reports', label: `Error Queue (${openReports})` },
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

      {/* --- IMPORT --- */}
      {tab === 'import' && (
        <div className="rs-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFormat('json');
                  setRawImport(SAMPLE_JSON);
                }}
                className={`rs-focus min-h-[36px] px-3 rounded-lg text-xs font-semibold border ${
                  format === 'json'
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#111827] border-[#E5E3DC]'
                }`}
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormat('csv');
                  setRawImport(SAMPLE_CSV);
                }}
                className={`rs-focus min-h-[36px] px-3 rounded-lg text-xs font-semibold border ${
                  format === 'csv'
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#111827] border-[#E5E3DC]'
                }`}
              >
                CSV
              </button>
            </div>
            <label className="rs-focus cursor-pointer min-h-[38px] px-3.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] text-xs font-medium text-[#111827] inline-flex items-center gap-1.5 hover:border-[#4F46E5]">
              <Upload className="h-3.5 w-3.5" />
              <span>Load file</span>
              <input
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            value={rawImport}
            onChange={(e) => setRawImport(e.target.value)}
            rows={10}
            className="rs-focus w-full rounded-xl border border-[#E5E3DC] bg-[#FAF9F6] p-3.5 font-mono text-xs text-[#111827]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleRunImport}
              className="rs-focus min-h-[44px] px-5 rounded-lg bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA]"
            >
              Validate & import into bank
            </button>
            {importFeedback && (
              <span className="text-xs font-semibold text-[#047857]">{importFeedback}</span>
            )}
          </div>

          {importErrors.length > 0 && (
            <ul className="rounded-lg bg-[#FEE2E2]/60 border border-[#B91C1C]/30 p-3 text-xs text-[#7F1D1D] space-y-1 list-disc pl-6">
              {importErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* --- TRAP TAGGING --- */}
      {tab === 'traps' && (
        <div className="rs-card divide-y divide-[#E5E3DC]">
          {questions.slice(0, 12).map((q) => {
            const editing = editingId === q.id;
            return (
              <div key={q.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#4B5563]">
                      {q.id} · {q.subject} · {q.topic} ·{' '}
                      {q.isTrapDrill ? 'Trap Drill Active' : 'Standard'}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">{q.stem}</p>
                    {!editing && (
                      <p className="mt-1 text-xs text-[#92400E]">
                        Tag: {q.trapType} — {q.ruleOfThumb}
                      </p>
                    )}
                  </div>
                  {!editing && (
                    <button
                      type="button"
                      onClick={() => startEditTrap(q)}
                      className="rs-focus min-h-[38px] px-3 rounded-lg border border-[#E5E3DC] text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
                    >
                      Edit trap
                    </button>
                  )}
                </div>

                {editing && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <input
                      type="text"
                      value={trapDraft.trapType}
                      onChange={(e) => setTrapDraft({ ...trapDraft, trapType: e.target.value })}
                      placeholder="Trap type label"
                      className="rs-focus min-h-[40px] rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <input
                      type="text"
                      value={trapDraft.ruleOfThumb}
                      onChange={(e) => setTrapDraft({ ...trapDraft, ruleOfThumb: e.target.value })}
                      placeholder="One-line rule of thumb"
                      className="rs-focus min-h-[40px] rounded-lg border border-[#E5E3DC] px-3 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={trapDraft.commonTrap}
                      onChange={(e) => setTrapDraft({ ...trapDraft, commonTrap: e.target.value })}
                      placeholder="Why candidates fall for this trap"
                      className="rs-focus sm:col-span-2 rounded-lg border border-[#E5E3DC] p-2.5 text-xs"
                    />
                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#111827]">
                      <input
                        type="checkbox"
                        checked={trapDraft.isTrapDrill}
                        onChange={(e) => setTrapDraft({ ...trapDraft, isTrapDrill: e.target.checked })}
                      />
                      <span>Include in daily 5-Minute Trap-First Drill pool</span>
                    </label>
                    <div className="sm:col-span-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={saveTrapEdit}
                        className="rs-focus min-h-[40px] px-4 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold"
                      >
                        Save tag
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rs-focus min-h-[40px] px-4 rounded-lg border border-[#E5E3DC] text-xs font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* --- REPORTED ERROR QUEUE --- */}
      {tab === 'reports' && (
        <div className="rs-card divide-y divide-[#E5E3DC]">
          {reports.length === 0 ? (
            <p className="p-6 text-sm text-[#4B5563]">No reported errors right now.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#4B5563]">
                    {rep.questionId} · {rep.subject} · {rep.reason} ·{' '}
                    <span className={rep.status === 'resolved' ? 'text-[#047857]' : 'text-[#B91C1C]'}>
                      {rep.status}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-[#111827]">{rep.note}</p>
                </div>
                {rep.status === 'open' ? (
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id)}
                    className="rs-focus min-h-[38px] px-3.5 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                  >
                    Mark resolved
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Resolved</span>
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
