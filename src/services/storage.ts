/**
 * ReadySpace Local Persistence Layer
 * ---------------------------------------------------------------------------
 * Handles offline-first localStorage caching for user profile, CBT attempts,
 * auto-saved active exam sessions, Mistake Notebook, syllabus progress, and
 * university clearance checklists.
 *
 * FIREBASE AUTH / FIRESTORE REPLACEMENT GUIDE:
 * - Wrap each load/save helper with `if (auth.currentUser)` Firestore sync
 *   while keeping localStorage as an instant zero-latency offline cache.
 */

import type {
  ActiveCBTSession,
  ExamAttempt,
  MistakeRecord,
  OptionKey,
  Question,
  UserProfile,
} from '../types/readyspace';

const KEYS = {
  PROFILE: 'readyspace_profile_v1',
  ATTEMPTS: 'readyspace_attempts_v1',
  MISTAKES: 'readyspace_mistakes_v1',
  ACTIVE_SESSION: 'readyspace_active_cbt_v1',
  SYLLABUS: 'readyspace_syllabus_v1',
  CLEARANCE: 'readyspace_clearance_v1',
  WEEKLY_BEST: 'readyspace_weekly_best_v1',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Candidate',
  track: 'JAMB_UTME',
  targetSchool: 'University of Benin (UNIBEN)',
  targetCourse: 'Medicine & Surgery',
  subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
  examDateIso: '2027-04-17T08:00:00Z',
  streakDays: 3,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  xp: 240,
  tier: 'free',
  referralCode: 'READY-BEN26',
  referralsCount: 1,
  onboardingComplete: false,
  mockRsvp: false,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function loadProfile(): UserProfile {
  return { ...DEFAULT_PROFILE, ...readJson<Partial<UserProfile>>(KEYS.PROFILE, {}) };
}

export function saveProfile(profile: UserProfile): void {
  writeJson(KEYS.PROFILE, profile);
}

export function loadAttempts(): ExamAttempt[] {
  const existing = readJson<ExamAttempt[] | null>(KEYS.ATTEMPTS, null);
  if (existing) return existing;
  // Lightweight starter trend so Analytics charts are immediately informative
  const daysAgo = (d: number) => new Date(Date.now() - d * 86400_000).toISOString();
  const starter: ExamAttempt[] = [
    {
      id: 'att-seed-1',
      timestamp: daysAgo(9),
      mode: 'diagnostic',
      subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
      totalQuestions: 5,
      correctCount: 2,
      utmeScore: 160,
      durationSeconds: 185,
      perSubject: {
        'Use of English': { total: 2, correct: 1, seconds: 64 },
        Biology: { total: 1, correct: 1, seconds: 32 },
        Chemistry: { total: 1, correct: 0, seconds: 45 },
        Physics: { total: 1, correct: 0, seconds: 44 },
      },
      answers: {},
      flaggedIds: [],
    },
    {
      id: 'att-seed-2',
      timestamp: daysAgo(5),
      mode: 'drill',
      subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
      totalQuestions: 5,
      correctCount: 3,
      utmeScore: 240,
      durationSeconds: 158,
      perSubject: {
        'Use of English': { total: 2, correct: 2, seconds: 49 },
        Biology: { total: 1, correct: 0, seconds: 35 },
        Chemistry: { total: 1, correct: 1, seconds: 38 },
        Physics: { total: 1, correct: 0, seconds: 36 },
      },
      answers: {},
      flaggedIds: [],
    },
    {
      id: 'att-seed-3',
      timestamp: daysAgo(2),
      mode: 'practice',
      subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'],
      totalQuestions: 8,
      correctCount: 6,
      utmeScore: 300,
      durationSeconds: 224,
      perSubject: {
        'Use of English': { total: 2, correct: 2, seconds: 44 },
        Biology: { total: 2, correct: 2, seconds: 52 },
        Chemistry: { total: 2, correct: 1, seconds: 62 },
        Physics: { total: 2, correct: 1, seconds: 66 },
      },
      answers: {},
      flaggedIds: [],
    },
  ];
  writeJson(KEYS.ATTEMPTS, starter);
  return starter;
}

export function saveAttempt(attempt: ExamAttempt): ExamAttempt[] {
  const list = [...loadAttempts(), attempt];
  writeJson(KEYS.ATTEMPTS, list);
  return list;
}

export function loadMistakes(): MistakeRecord[] {
  const existing = readJson<MistakeRecord[] | null>(KEYS.MISTAKES, null);
  if (existing) return existing;
  // Seed 2 real traps so Mistake Notebook feels immediately actionable
  const seeded: MistakeRecord[] = [
    {
      questionId: 'phy-001',
      subject: 'Physics',
      topic: 'Kinematics & Motion',
      wrongCount: 1,
      consecutivePasses: 0,
      cleared: false,
      lastAttempted: new Date(Date.now() - 86400_000 * 2).toISOString(),
      lastPickedOption: 'A',
    },
    {
      questionId: 'chm-001',
      subject: 'Chemistry',
      topic: 'Acids, Bases & pH',
      wrongCount: 1,
      consecutivePasses: 1,
      cleared: false,
      lastAttempted: new Date(Date.now() - 86400_000).toISOString(),
      lastPickedOption: 'A',
    },
  ];
  writeJson(KEYS.MISTAKES, seeded);
  return seeded;
}

export function recordQuestionOutcome(
  question: Question,
  picked: OptionKey,
  isCorrect: boolean,
): MistakeRecord[] {
  const list = loadMistakes();
  const idx = list.findIndex((m) => m.questionId === question.id);
  const now = new Date().toISOString();

  if (isCorrect) {
    if (idx >= 0) {
      const nextPasses = list[idx].consecutivePasses + 1;
      list[idx] = {
        ...list[idx],
        consecutivePasses: nextPasses,
        cleared: nextPasses >= 2,
        lastAttempted: now,
      };
    }
  } else {
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        wrongCount: list[idx].wrongCount + 1,
        consecutivePasses: 0,
        cleared: false,
        lastAttempted: now,
        lastPickedOption: picked,
      };
    } else {
      list.unshift({
        questionId: question.id,
        subject: question.subject,
        topic: question.topic,
        wrongCount: 1,
        consecutivePasses: 0,
        cleared: false,
        lastAttempted: now,
        lastPickedOption: picked,
      });
    }
  }

  writeJson(KEYS.MISTAKES, list);
  return list;
}

export function loadActiveSession(): ActiveCBTSession | null {
  return readJson<ActiveCBTSession | null>(KEYS.ACTIVE_SESSION, null);
}

export function saveActiveSession(session: ActiveCBTSession | null): void {
  if (!session) {
    localStorage.removeItem(KEYS.ACTIVE_SESSION);
    return;
  }
  writeJson(KEYS.ACTIVE_SESSION, session);
}

export function loadCheckedMap(kind: 'syllabus' | 'clearance'): Record<string, boolean> {
  return readJson<Record<string, boolean>>(
    kind === 'syllabus' ? KEYS.SYLLABUS : KEYS.CLEARANCE,
    {},
  );
}

export function saveCheckedMap(
  kind: 'syllabus' | 'clearance',
  map: Record<string, boolean>,
): void {
  writeJson(kind === 'syllabus' ? KEYS.SYLLABUS : KEYS.CLEARANCE, map);
}

export interface WeeklyBest {
  score: number;
  completionSeconds: number;
  completedAt: string;
}

export function loadWeeklyBest(): WeeklyBest | null {
  return readJson<WeeklyBest | null>(KEYS.WEEKLY_BEST, null);
}

export function saveWeeklyBestIfBetter(score: number, completionSeconds: number): WeeklyBest {
  const prev = loadWeeklyBest();
  const shouldReplace =
    !prev ||
    score > prev.score ||
    (score === prev.score && completionSeconds < prev.completionSeconds);

  const next = shouldReplace
    ? { score, completionSeconds, completedAt: new Date().toISOString() }
    : prev;
  writeJson(KEYS.WEEKLY_BEST, next);
  return next;
}
