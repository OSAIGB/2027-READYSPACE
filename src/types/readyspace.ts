/**
 * Core domain models for ReadySpace.
 * Designed to map cleanly onto Firestore collections later:
 *   users/{uid}
 *   questions/{questionId}
 *   attempts/{attemptId}
 *   mistakes/{uid_questionId}
 *   errorReports/{reportId}
 *   subscriptions/{uid}
 */

export type ExamTrack = 'JAMB_UTME' | 'DIRECT_ENTRY' | 'JUPEB' | 'POST_UTME';

export type SubjectName =
  | 'Use of English'
  | 'Mathematics'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'Economics'
  | 'Government'
  | 'Literature-in-English';

export type CBTMode = 'practice' | 'topic' | 'exam' | 'drill' | 'diagnostic' | 'weekly_challenge';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type AppTab =
  | 'home'
  | 'cbt'
  | 'library'
  | 'analytics'
  | 'community'
  | 'clearance'
  | 'admin';

export interface Question {
  id: string;
  subject: SubjectName;
  topic: string;
  year: string;
  source: 'JAMB' | 'UNIBEN Post-UTME' | 'JUPEB' | 'DE';
  difficulty: Difficulty;
  stem: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  /** Trap-first remediation metadata */
  trapType: string;
  commonTrap: string;
  trapOption?: OptionKey;
  explanation: string;
  ruleOfThumb: string;
  microLesson?: {
    title: string;
    durationSec: number;
    summary: string;
    mediaUrl?: string; // Ready for Cloud Storage / YouTube-lite embed URL
  };
  isTrapDrill?: boolean;
  isWeeklyChallenge?: boolean;
}

export interface UserProfile {
  name: string;
  track: ExamTrack;
  targetSchool: string;
  targetCourse: string;
  subjects: SubjectName[];
  examDateIso: string;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  xp: number;
  tier: 'free' | 'pro';
  referralCode: string;
  referralsCount: number;
  onboardingComplete: boolean;
  mockRsvp: boolean;
  /** Prepared for future Firebase Auth UID binding */
  uid?: string;
}

export interface ExamAttempt {
  id: string;
  timestamp: string;
  mode: CBTMode;
  subjects: SubjectName[];
  topicFilter?: string;
  totalQuestions: number;
  correctCount: number;
  utmeScore: number; // Scaled out of 400
  durationSeconds: number;
  perSubject: Record<
    string,
    {
      total: number;
      correct: number;
      seconds: number;
    }
  >;
  answers: Record<string, OptionKey>;
  flaggedIds: string[];
}

export interface MistakeRecord {
  questionId: string;
  subject: SubjectName;
  topic: string;
  wrongCount: number;
  consecutivePasses: number; // Must reach 2 to clear
  cleared: boolean;
  lastAttempted: string;
  lastPickedOption?: OptionKey;
}

export interface ActiveCBTSession {
  id: string;
  mode: CBTMode;
  title: string;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, OptionKey>;
  flaggedIds: string[];
  startedAt: string;
  remainingSeconds: number; // 0 for untimed practice
  totalDurationSeconds: number;
  perQuestionSeconds: Record<string, number>;
  questionEnteredAt: number;
}

export interface ReportedError {
  id: string;
  questionId: string;
  subject: SubjectName;
  reason: 'Wrong answer key' | 'Typo or formatting' | 'Unclear explanation' | 'Out of syllabus';
  note: string;
  reportedAt: string;
  status: 'open' | 'resolved';
}

export interface SubjectCourseRule {
  course: string;
  faculty: string;
  required: SubjectName[];
  /** Optional elective choices where any listed satisfies slot */
  alternatives?: SubjectName[][];
  cutOffHint: string;
  note: string;
}

export interface VerifiedUpdate {
  id: string;
  track: ExamTrack | 'ALL';
  title: string;
  dateLabel: string;
  source: string;
  summary: string;
  pinned?: boolean;
}

export interface ClearanceItem {
  id: string;
  track: 'UNIBEN' | 'JUPEB' | 'DIRECT_ENTRY';
  title: string;
  detail: string;
  deadlineIso: string;
  feeHint?: string;
}

export interface CheatSheetSection {
  id: string;
  subject: SubjectName;
  title: string;
  points: { label: string; formulaOrRule: string; trapNote: string }[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  school: string;
  score: number; // out of 400
  completionSeconds: number;
  streak: number;
  isCurrentUser?: boolean;
}

export interface ImportResult {
  added: number;
  skipped: number;
  errors: string[];
}
