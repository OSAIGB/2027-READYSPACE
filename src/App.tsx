/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Home,
  Laptop,
  Menu,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { AnalyticsParentCard } from './components/AnalyticsParentCard';
import { CBTSimulator } from './components/CBTSimulator';
import { ClearanceTiers } from './components/ClearanceTiers';
import { CommunityChallenge } from './components/CommunityChallenge';
import { HomeDashboard } from './components/HomeDashboard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemediationLibrary } from './components/RemediationLibrary';
import {
  getDiagnosticSet,
  getQuestionsBySubjects,
  getTrapFirstDrill,
  getWeeklyChallengeSet,
} from './services/questionBank';
import {
  loadActiveSession,
  loadAttempts,
  loadCheckedMap,
  loadMistakes,
  loadProfile,
  loadWeeklyBest,
  recordQuestionOutcome,
  saveActiveSession,
  saveAttempt,
  saveCheckedMap,
  saveProfile,
  saveWeeklyBestIfBetter,
} from './services/storage';
import type {
  ActiveCBTSession,
  AppTab,
  CBTMode,
  ExamAttempt,
  MistakeRecord,
  OptionKey,
  Question,
  SubjectName,
  UserProfile,
} from './types/readyspace';

const DESKTOP_NAV: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'cbt', label: 'CBT Exam' },
  { id: 'library', label: 'Library' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'community', label: 'Community' },
];

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());
  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() => loadMistakes());
  const [activeSession, setActiveSession] = useState<ActiveCBTSession | null>(() =>
    loadActiveSession(),
  );
  const [syllabusChecked, setSyllabusChecked] = useState<Record<string, boolean>>(() =>
    loadCheckedMap('syllabus'),
  );
  const [clearanceChecked, setClearanceChecked] = useState<Record<string, boolean>>(() =>
    loadCheckedMap('clearance'),
  );
  const [weeklyBest, setWeeklyBest] = useState(() => loadWeeklyBest());

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !loadProfile().onboardingComplete,
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const [cbtInitialSubject, setCbtInitialSubject] = useState<SubjectName | undefined>(undefined);
  const [, setBankTick] = useState(0);

  const persistProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const handleStartSession = useCallback(
    (mode: CBTMode, title: string, questions: Question[], durationSeconds: number) => {
      const next: ActiveCBTSession = {
        id: `sess-${Date.now()}`,
        mode,
        title,
        questionIds: questions.map((q) => q.id),
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        startedAt: new Date().toISOString(),
        remainingSeconds: durationSeconds,
        totalDurationSeconds: durationSeconds,
        perQuestionSeconds: {},
        questionEnteredAt: Date.now(),
      };
      setActiveSession(next);
      saveActiveSession(next);
      setActiveTab('cbt');
    },
    [],
  );

  const handleUpdateSession = useCallback((next: ActiveCBTSession) => {
    setActiveSession(next);
    saveActiveSession(next);
  }, []);

  const handleExitSession = useCallback(() => {
    setActiveSession(null);
    saveActiveSession(null);
  }, []);

  const handleCompleteAttempt = useCallback(
    (
      attempt: ExamAttempt,
      outcomes: { q: Question; picked: OptionKey; correct: boolean }[],
    ) => {
      const updatedAttempts = saveAttempt(attempt);
      setAttempts(updatedAttempts);

      let latestMistakes = mistakes;
      for (const item of outcomes) {
        latestMistakes = recordQuestionOutcome(item.q, item.picked, item.correct);
      }
      setMistakes([...latestMistakes]);

      if (attempt.mode === 'weekly_challenge') {
        const best = saveWeeklyBestIfBetter(attempt.utmeScore, attempt.durationSeconds);
        setWeeklyBest(best);
      }

      const today = new Date().toISOString().slice(0, 10);
      const earnedXp = 20 + attempt.correctCount * 10 + (attempt.mode === 'diagnostic' ? 40 : 0);
      const nextStreak =
        profile.lastStudyDate === today ? profile.streakDays : profile.streakDays + 1;
      persistProfile({
        ...profile,
        xp: profile.xp + earnedXp,
        streakDays: nextStreak,
        lastStudyDate: today,
      });

      setActiveSession(null);
      saveActiveSession(null);
    },
    [mistakes, profile, persistProfile],
  );

  const handleOnboardingComplete = (nextProfile: UserProfile, startDiagnosticNow: boolean) => {
    persistProfile(nextProfile);
    setShowOnboarding(false);
    if (startDiagnosticNow) {
      const qs = getDiagnosticSet(nextProfile.subjects);
      handleStartSession('diagnostic', '5-Minute Diagnostic Starter', qs, 300);
    } else {
      setActiveTab('home');
    }
  };

  const handleStartTrapDrill = () => {
    const qs = getTrapFirstDrill(profile.subjects, 5);
    handleStartSession('drill', "Today's 5-Minute Trap-First Drill", qs, 300);
  };

  const handleStartWeeklyChallenge = () => {
    const qs = getWeeklyChallengeSet(profile.subjects);
    handleStartSession('weekly_challenge', 'Weekly Challenge Sprint', qs, 240);
  };

  const handlePracticeSubject = (subject: SubjectName) => {
    setCbtInitialSubject(subject);
    const qs = getQuestionsBySubjects([subject], { shuffle: true, limit: 6 });
    handleStartSession('topic', `${subject} · Focus Drill`, qs, 0);
  };

  const handleRetestOutcome = (q: Question, picked: OptionKey, isCorrect: boolean) => {
    const updated = recordQuestionOutcome(q, picked, isCorrect);
    setMistakes([...updated]);
    if (isCorrect) {
      persistProfile({ ...profile, xp: profile.xp + 15 });
    }
  };

  const handleToggleSyllabus = (key: string) => {
    const next = { ...syllabusChecked, [key]: !syllabusChecked[key] };
    setSyllabusChecked(next);
    saveCheckedMap('syllabus', next);
  };

  const handleToggleClearance = (id: string) => {
    const next = { ...clearanceChecked, [id]: !clearanceChecked[id] };
    setClearanceChecked(next);
    saveCheckedMap('clearance', next);
  };

  const navigateTo = (tab: AppTab) => {
    setActiveTab(tab);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (showOnboarding) {
    return (
      <>
        <OnboardingFlow
          initialProfile={profile}
          onComplete={handleOnboardingComplete}
          onCancel={() => {
            persistProfile({ ...profile, onboardingComplete: true });
            setShowOnboarding(false);
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111827]">
      {/* Clean 3-Zone Top Bar (Desktop) & Compact Top Header (Mobile <= 52px) */}
      <header className="sticky top-0 z-30 h-[52px] md:h-[64px] bg-white/95 backdrop-blur-md border-b border-[#E5E3DC]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="rs-focus font-display text-lg sm:text-xl font-bold tracking-tight text-[#4F46E5] whitespace-nowrap shrink-0"
          >
            ReadySpace
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5563]"
            aria-label="Primary navigation"
          >
            {DESKTOP_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`rs-focus py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#4F46E5] border-[#4F46E5] font-semibold'
                      : 'border-transparent hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('clearance')}
                className={`rs-focus text-xs font-medium whitespace-nowrap shrink-0 ${
                  activeTab === 'clearance' || activeTab === 'admin'
                    ? 'text-[#4F46E5] underline underline-offset-4'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Clearance
              </button>
              <PWAInstallButton compact />
            </div>
            <div className="md:hidden">
              <PWAInstallButton compact />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        {activeTab === 'home' && (
          <HomeDashboard
            profile={profile}
            attempts={attempts}
            mistakes={mistakes}
            activeSession={activeSession}
            onStartTrapDrill={handleStartTrapDrill}
            onStartWeeklyChallenge={handleStartWeeklyChallenge}
            onResumeSession={() => navigateTo('cbt')}
            onDiscardSession={handleExitSession}
            onNavigate={navigateTo}
            onEditOnboarding={() => setShowOnboarding(true)}
            onPracticeSubject={handlePracticeSubject}
          />
        )}

        {activeTab === 'cbt' && (
          <CBTSimulator
            profile={profile}
            session={activeSession}
            onStartSession={handleStartSession}
            onUpdateSession={handleUpdateSession}
            onCompleteAttempt={handleCompleteAttempt}
            onExitSession={handleExitSession}
            onOpenLibrary={() => navigateTo('library')}
            onErrorReported={() => setBankTick((t) => t + 1)}
            initialSubject={cbtInitialSubject}
          />
        )}

        {activeTab === 'library' && (
          <RemediationLibrary
            profile={profile}
            mistakes={mistakes}
            syllabusChecked={syllabusChecked}
            onToggleSyllabus={handleToggleSyllabus}
            onRetestOutcome={handleRetestOutcome}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsParentCard
            profile={profile}
            attempts={attempts}
            mistakes={mistakes}
            onDrillSubject={handlePracticeSubject}
          />
        )}

        {activeTab === 'community' && (
          <CommunityChallenge
            profile={profile}
            weeklyBest={weeklyBest}
            onStartWeeklyChallenge={handleStartWeeklyChallenge}
            onToggleMockRsvp={() =>
              persistProfile({ ...profile, mockRsvp: !profile.mockRsvp })
            }
          />
        )}

        {activeTab === 'clearance' && (
          <ClearanceTiers
            profile={profile}
            clearanceChecked={clearanceChecked}
            onToggleClearance={handleToggleClearance}
            onUpgradePreview={(tier) => persistProfile({ ...profile, tier })}
            onOpenAdmin={() => navigateTo('admin')}
          />
        )}

        {activeTab === 'admin' && (
          <AdminConsole
            attempts={attempts}
            onDataChanged={() => setBankTick((t) => t + 1)}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E5E3DC] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[#4B5563]">
          <span>ReadySpace · Offline-first prep for Nigerian candidates</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('clearance')}
              className="hover:text-[#111827]"
            >
              Clearance & Plans
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="hover:text-[#111827]"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (58px + safe area — keeps total sticky height <= 15% viewport) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E3DC] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-[58px]">
          {[
            { id: 'home' as const, label: 'Home', icon: Home },
            { id: 'cbt' as const, label: 'CBT', icon: Laptop },
            { id: 'library' as const, label: 'Library', icon: BookOpen },
            { id: 'analytics' as const, label: 'Stats', icon: BarChart3 },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                className={`rs-focus flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? 'text-[#4F46E5] font-semibold' : 'text-[#4B5563]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`rs-focus flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'community' || activeTab === 'clearance' || activeTab === 'admin'
                ? 'text-[#4F46E5] font-semibold'
                : 'text-[#4B5563]'
            }`}
          >
            <Menu className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45"
          role="dialog"
          aria-modal="true"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white p-5 pb-8 space-y-2 border-t border-[#E5E3DC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E3DC]">
              <span className="font-display text-lg font-bold text-[#111827]">More</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="rs-focus min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4B5563]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('community')}
              className="rs-focus w-full min-h-[52px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-[#111827] hover:bg-[#FAF9F6]"
            >
              <Users className="h-5 w-5 text-[#4F46E5]" />
              <span>Community & Weekly Challenge</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('clearance')}
              className="rs-focus w-full min-h-[52px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-[#111827] hover:bg-[#FAF9F6]"
            >
              <ClipboardCheck className="h-5 w-5 text-[#4F46E5]" />
              <span>Clearance Checklist & Tiers</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="rs-focus w-full min-h-[52px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-[#111827] hover:bg-[#FAF9F6]"
            >
              <Laptop className="h-5 w-5 text-[#4B5563]" />
              <span>Gated Admin Console</span>
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
