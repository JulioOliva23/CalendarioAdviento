export type EvidenceType = 'PHOTO' | 'AUDIO' | 'TEXT';
export type DayStatus = 'LOCKED' | 'AVAILABLE' | 'MISSED' | 'COMPLETED';
export type LockReason = 'TIME' | 'PREVIOUS' | null;

export interface Participant {
  id: string;
  name: string;
  email: string | null;
  avatarColor: string;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  createdAt: string;
}

export interface DaySummary {
  day: number;
  icon: string;
  evidenceType: EvidenceType | null;
  status: DayStatus;
  lockReason: LockReason;
  canOpen: boolean;
  unlocksAt: string;
  deadline: string;
  verseRead: boolean;
  completedAt: string | null;
  lifeLost: boolean;
}

export interface WeekSummary {
  key: 'week1' | 'week2' | 'week3' | 'final';
  label: string;
  from: number;
  to: number;
  completed: number;
  lit: boolean;
}

export interface PenaltyEvents {
  missedDays: number[];
  livesLost: number;
  streakReset: boolean;
}

export interface CalendarState {
  now: string;
  year: number;
  participant: Participant;
  lights: { on: number; total: number };
  weeks: WeekSummary[];
  starLit: boolean;
  days: DaySummary[];
  events: PenaltyEvents;
}

export interface Evidence {
  type: EvidenceType;
  text: string | null;
  dataUrl: string | null;
}

export interface DayDetail {
  day: number;
  icon: string;
  evidenceType: EvidenceType;
  status: DayStatus;
  lockReason: LockReason;
  canOpen: boolean;
  unlocksAt: string;
  deadline: string;
  content: { reference: string; verse: string; challenge: string } | null;
  verseReadAt: string | null;
  completedAt: string | null;
  lifeLost: boolean;
  evidence: Evidence | null;
}

export interface SubmitResult {
  participant: Participant;
  day: DayDetail;
  events: {
    streakIncreased: boolean;
    streak: number;
    lightsOn: number;
    weekLit: WeekSummary['key'] | null;
    allCompleted: boolean;
  };
}

export interface AppConfig {
  year: number;
  timeZone: string;
  totalDays: number;
  maxLives: number;
  simulationEnabled: boolean;
  now: string;
  firstUnlockAt: string;
}

export interface SubmitEvidencePayload {
  type: EvidenceType;
  text?: string;
  dataUrl?: string;
}

export interface CreateParticipantPayload {
  name: string;
  email?: string;
  avatarColor: string;
}
