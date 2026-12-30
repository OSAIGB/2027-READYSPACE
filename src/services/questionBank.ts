/**
 * ReadySpace Question Bank Service Layer
 * ---------------------------------------------------------------------------
 * Currently backed by local seed JSON (`src/data/seedQuestions.json`) plus a
 * localStorage overlay for Admin imports, trap-tagging edits, and reported
 * question errors so the PWA works 100% offline with zero network calls.
 *
 * FIRESTORE / CLOUD STORAGE REPLACEMENT GUIDE:
 * 1. Swap `loadOverlayQuestions()` / `saveOverlayQuestions()` with Firestore
 *    collection queries on `questions` (enable offline persistence with
 *    `persistentLocalCache()` so low-data candidates keep cached banks).
 * 2. Keep `seedQuestions.json` as an offline fallback bundle when a device
 *    first installs before its initial Firestore sync completes.
 * 3. Store any micro-lesson audio/diagram media URLs in Cloud Storage and
 *    reference them via `question.microLesson.mediaUrl`.
 * 4. Route `importQuestions()` and `updateTrapMeta()` through Firebase Auth
 *    admin custom claims (`request.auth.token.role == 'admin'`).
 */

import seedData from '../data/seedQuestions.json';
import type {
  ImportResult,
  OptionKey,
  Question,
  ReportedError,
  SubjectName,
} from '../types/readyspace';

const KEYS = {
  IMPORTED_QUESTIONS: 'readyspace_imported_questions_v1',
  QUESTION_OVERRIDES: 'readyspace_question_overrides_v1',
  REPORTED_ERRORS: 'readyspace_reported_errors_v1',
} as const;

const VALID_OPTIONS: OptionKey[] = ['A', 'B', 'C', 'D'];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or private browsing — keep app functional in memory
  }
}

/**
 * Returns all questions: local seed JSON + admin-imported additions + trap edits.
 * TODO (Firestore): replace with `getDocs(query(collection(db, 'questions'), ...))`
 * cached locally via IndexedDB for offline-first exam prep.
 */
export function getAllQuestions(): Question[] {
  const base = seedData as Question[];
  const imported = safeReadJson<Question[]>(KEYS.IMPORTED_QUESTIONS, []);
  const overrides = safeReadJson<Record<string, Partial<Question>>>(
    KEYS.QUESTION_OVERRIDES,
    {},
  );

  const merged = new Map<string, Question>();
  for (const q of [...base, ...imported]) {
    const patch = overrides[q.id];
    merged.set(q.id, patch ? { ...q, ...patch } : q);
  }
  return Array.from(merged.values());
}

/**
 * Lookup a single question by ID.
 * TODO (Firestore): replace with `getDoc(doc(db, 'questions', id))`.
 */
export function getQuestionById(id: string): Question | undefined {
  return getAllQuestions().find((q) => q.id === id);
}

/**
 * Fetch questions filtered by one or more subjects and optional topic string.
 * TODO (Firestore): replace with compound `where('subject', 'in', subjects)`.
 */
export function getQuestionsBySubjects(
  subjects: SubjectName[],
  options?: { topic?: string; limit?: number; shuffle?: boolean },
): Question[] {
  let pool = getAllQuestions().filter((q) => subjects.includes(q.subject));
  if (options?.topic && options.topic !== 'All Topics') {
    pool = pool.filter((q) => q.topic === options.topic);
  }
  if (options?.shuffle) {
    pool = [...pool].sort(() => Math.random() - 0.5);
  }
  if (options?.limit && options.limit > 0) {
    pool = pool.slice(0, options.limit);
  }
  return pool;
}

/**
 * Build Today's 5-Minute Trap-First Drill prioritizing high-trap items across
 * the candidate's selected 4 subjects.
 * TODO (Firestore): replace with `where('isTrapDrill', '==', true)`.
 */
export function getTrapFirstDrill(subjects: SubjectName[], count = 5): Question[] {
  const all = getAllQuestions().filter((q) => subjects.includes(q.subject));
  const traps = all.filter((q) => q.isTrapDrill);
  const rest = all.filter((q) => !q.isTrapDrill);

  // Pick one per subject first so the drill balances the candidate's combo
  const picked: Question[] = [];
  const usedIds = new Set<string>();

  for (const subject of subjects) {
    const candidate =
      traps.find((q) => q.subject === subject && !usedIds.has(q.id)) ??
      rest.find((q) => q.subject === subject && !usedIds.has(q.id));
    if (candidate) {
      picked.push(candidate);
      usedIds.add(candidate.id);
    }
  }

  for (const q of [...traps, ...rest]) {
    if (picked.length >= count) break;
    if (!usedIds.has(q.id)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  return picked.slice(0, count);
}

/**
 * Build the 5-minute diagnostic starter during onboarding.
 * TODO (Firestore): pull curated diagnostic tag set from `configs/diagnostic`.
 */
export function getDiagnosticSet(subjects: SubjectName[]): Question[] {
  return getTrapFirstDrill(subjects, Math.min(5, Math.max(4, subjects.length)));
}

/**
 * Build this week's standardized Weekly Challenge set.
 * TODO (Firestore): fetch active doc from `challenges/{weekKey}`.
 */
export function getWeeklyChallengeSet(subjects: SubjectName[]): Question[] {
  const all = getAllQuestions();
  const inCombo = all.filter((q) => q.isWeeklyChallenge && subjects.includes(q.subject));
  if (inCombo.length >= 4) {
    return inCombo.slice(0, 6);
  }
  const otherWeekly = all.filter(
    (q) => q.isWeeklyChallenge && !inCombo.some((x) => x.id === q.id),
  );
  return [...inCombo, ...otherWeekly].slice(0, 6);
}

/**
 * List unique topics available for a subject.
 */
export function getTopicsForSubject(subject: SubjectName): string[] {
  const topics = new Set<string>();
  for (const q of getAllQuestions()) {
    if (q.subject === subject) topics.add(q.topic);
  }
  return Array.from(topics).sort();
}

/**
 * Admin: Update trap metadata or answer explanation on a question.
 * TODO (Firestore): `updateDoc(doc(db, 'questions', id), patch)` guarded by admin role.
 */
export function updateQuestionTrapMeta(
  id: string,
  patch: Pick<
    Question,
    'trapType' | 'commonTrap' | 'ruleOfThumb' | 'explanation' | 'isTrapDrill' | 'trapOption'
  >,
): void {
  const overrides = safeReadJson<Record<string, Partial<Question>>>(
    KEYS.QUESTION_OVERRIDES,
    {},
  );
  overrides[id] = { ...(overrides[id] ?? {}), ...patch };
  safeWriteJson(KEYS.QUESTION_OVERRIDES, overrides);
}

/**
 * Admin: Parse and import JSON or CSV question rows into the local bank.
 * TODO (Firestore): use `writeBatch(db)` to upsert into `questions` collection.
 */
export function importQuestionsFromText(raw: string, format: 'json' | 'csv'): ImportResult {
  const errors: string[] = [];
  const existingIds = new Set(getAllQuestions().map((q) => q.id));
  const imported = safeReadJson<Question[]>(KEYS.IMPORTED_QUESTIONS, []);
  let added = 0;
  let skipped = 0;

  const validateAndPush = (row: Partial<Question>, idx: number) => {
    const label = `Row ${idx + 1}`;
    if (!row.stem || !row.subject || !row.options || !row.correctOption) {
      errors.push(`${label}: Missing required field (subject, stem, options, correctOption).`);
      skipped++;
      return;
    }
    if (!VALID_OPTIONS.includes(row.correctOption)) {
      errors.push(`${label}: correctOption must be A, B, C, or D.`);
      skipped++;
      return;
    }
    const id = row.id?.trim() || `imp-${Date.now()}-${idx}`;
    if (existingIds.has(id)) {
      errors.push(`${label}: Duplicate id "${id}" skipped.`);
      skipped++;
      return;
    }
    const newQ: Question = {
      id,
      subject: row.subject,
      topic: row.topic?.trim() || 'General',
      year: row.year?.trim() || '2026',
      source: row.source || 'JAMB',
      difficulty: row.difficulty || 'medium',
      stem: row.stem.trim(),
      options: {
        A: String(row.options.A ?? '').trim(),
        B: String(row.options.B ?? '').trim(),
        C: String(row.options.C ?? '').trim(),
        D: String(row.options.D ?? '').trim(),
      },
      correctOption: row.correctOption,
      trapType: row.trapType?.trim() || 'Concept Trap',
      commonTrap: row.commonTrap?.trim() || 'Review the question stem carefully before choosing.',
      trapOption: row.trapOption,
      explanation: row.explanation?.trim() || 'Explanation pending editorial review.',
      ruleOfThumb: row.ruleOfThumb?.trim() || 'Verify units and keywords first.',
      isTrapDrill: Boolean(row.isTrapDrill),
      isWeeklyChallenge: Boolean(row.isWeeklyChallenge),
    };
    imported.push(newQ);
    existingIds.add(id);
    added++;
  };

  if (format === 'json') {
    try {
      const parsed = JSON.parse(raw);
      const rows = Array.isArray(parsed) ? parsed : [parsed];
      rows.forEach((r, i) => validateAndPush(r as Partial<Question>, i));
    } catch {
      return { added: 0, skipped: 0, errors: ['Invalid JSON syntax. Check commas and quotes.'] };
    }
  } else {
    // Simple CSV parser supporting quoted commas
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return { added: 0, skipped: 0, errors: ['CSV needs a header row and at least 1 data row.'] };
    }
    const splitCsv = (line: string): string[] => {
      const out: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    };

    const headers = splitCsv(lines[0]).map((h) => h.toLowerCase());
    const col = (arr: string[], name: string) => {
      const idx = headers.indexOf(name);
      return idx >= 0 ? arr[idx] ?? '' : '';
    };

    lines.slice(1).forEach((line, i) => {
      const cells = splitCsv(line);
      const correct = col(cells, 'correctoption').toUpperCase() as OptionKey;
      validateAndPush(
        {
          id: col(cells, 'id'),
          subject: col(cells, 'subject') as SubjectName,
          topic: col(cells, 'topic'),
          year: col(cells, 'year'),
          stem: col(cells, 'stem'),
          options: {
            A: col(cells, 'a'),
            B: col(cells, 'b'),
            C: col(cells, 'c'),
            D: col(cells, 'd'),
          },
          correctOption: correct,
          trapType: col(cells, 'traptype'),
          commonTrap: col(cells, 'commontrap'),
          explanation: col(cells, 'explanation'),
          ruleOfThumb: col(cells, 'ruleofthumb'),
        },
        i,
      );
    });
  }

  safeWriteJson(KEYS.IMPORTED_QUESTIONS, imported);
  return { added, skipped, errors };
}

/**
 * Reported question error queue (feeds Admin view).
 * TODO (Firestore): `addDoc(collection(db, 'errorReports'), report)`.
 */
export function getReportedErrors(): ReportedError[] {
  const existing = safeReadJson<ReportedError[] | null>(KEYS.REPORTED_ERRORS, null);
  if (existing) return existing;
  // Seed one realistic report so Admin queue demonstrates workflow immediately
  const seeded: ReportedError[] = [
    {
      id: 'rep-seed-1',
      questionId: 'phy-002',
      subject: 'Physics',
      reason: 'Unclear explanation',
      note: 'Please show the LCM step explicitly for 1/6 + 1/3 before inverting.',
      reportedAt: new Date(Date.now() - 86400_000 * 2).toISOString(),
      status: 'open',
    },
  ];
  safeWriteJson(KEYS.REPORTED_ERRORS, seeded);
  return seeded;
}

export function reportQuestionError(
  question: Question,
  reason: ReportedError['reason'],
  note: string,
): ReportedError {
  const list = getReportedErrors();
  const report: ReportedError = {
    id: `rep-${Date.now()}`,
    questionId: question.id,
    subject: question.subject,
    reason,
    note: note.trim() || 'Flagged during CBT session for review.',
    reportedAt: new Date().toISOString(),
    status: 'open',
  };
  safeWriteJson(KEYS.REPORTED_ERRORS, [report, ...list]);
  return report;
}

export function resolveErrorReport(id: string): void {
  const list = getReportedErrors().map((r) =>
    r.id === id ? { ...r, status: 'resolved' as const } : r,
  );
  safeWriteJson(KEYS.REPORTED_ERRORS, list);
}
