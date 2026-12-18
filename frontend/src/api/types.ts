export type EvidenceType = 'PHOTO' | 'AUDIO' | 'TEXT';
export type DayStatus = 'LOCKED' | 'AVAILABLE' | 'MISSED' | 'COMPLETED';
/** Los días sólo se bloquean por fecha (00:01 de cada día). */
export type LockReason = 'TIME' | null;
/**
 * Estado visual de la esfera: `on_time` (completado en su día, suma racha), `late` (completado
 * después, no suma), `lost` (perdido sin vidas, racha rota) o `pending` (todo lo demás).
 */
export type SphereState = 'pending' | 'on_time' | 'late' | 'lost';

export interface Participant {
  id: string;
  name: string;
  /** null si el participante aún no registró su correo (datos anteriores a la migración). */
  email: string | null;
  needsEmail: boolean;
  avatarColor: string;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  /** Permiso individual para usar el simulador de fecha (lo da el administrador). */
  canSimulate: boolean;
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
  sphereState: SphereState;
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
  sphereState: SphereState;
  evidence: Evidence | null;
}

export interface SubmitResult {
  participant: Participant;
  day: DayDetail;
  events: {
    streakIncreased: boolean;
    /** false si se entregó después de su día (no suma racha). */
    onTime: boolean;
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
  /** Límite de audio que valida el backend (MAX_AUDIO_SIZE_MB). */
  maxAudioSizeMb?: number;
  maxAudioBytes?: number;
}

export interface SubmitEvidencePayload {
  type: EvidenceType;
  text?: string;
  dataUrl?: string;
}

export interface LoginPayload {
  name: string;
  email: string;
  avatarColor?: string;
  claimParticipantId?: string;
}

export interface LoginResult extends Participant {
  created: boolean;
}

export interface LeaderboardEntry {
  position: number;
  name: string;
  avatarColor: string;
  streak: number;
  completedDays: number;
  missedDays: number;
  lives: number;
  maxLives: number;
  /** Suma de lo que tardó en cada reto desde su apertura (00:01), en segundos. */
  totalCompletionSeconds: number;
  avgCompletionSeconds: number;
  lastCompletedAt: string | null;
  isMe: boolean;
}

export interface Leaderboard {
  generatedAt: string;
  total: number;
  entries: LeaderboardEntry[];
}

export interface AdminParticipantRow {
  position: number;
  id: string;
  name: string;
  email: string | null;
  avatarColor: string;
  streak: number;
  bestStreak: number;
  canSimulate: boolean;
  completedDays: number;
  missedDays: number;
  lives: number;
  maxLives: number;
  createdAt: string;
  lastCompletedAt: string | null;
  totalCompletionSeconds: number;
  avgCompletionSeconds: number;
  /** Esferas «perdidas» (camufladas) sin completar. */
  lostSpheres: number;
  /** Retos completados a tiempo (los que suman racha): base de «Restaurar racha». */
  onTimeDays: number;
}

export interface AdminOverview {
  generatedAt: string;
  timeZone: string;
  today: string;
  totals: {
    participants: number;
    evidenceToday: number;
    activeToday: number;
    totalEvidence: number;
    averageStreak: number;
    maxStreak: number;
    maxStreakName: string | null;
  };
  participants: AdminParticipantRow[];
}

export interface AdminDay {
  day: number;
  icon: string;
  reference: string | null;
  challenge: string | null;
  expectedEvidence: EvidenceType | null;
  status: DayStatus;
  unlocksAt: string;
  verseReadAt: string | null;
  completedAt: string | null;
  lifeLostAt: string | null;
  evidence: Evidence | null;
}

/** Día del editor de /admin2. */
export interface AdminEditableDay {
  day: number;
  date: string;
  timeStatus: 'past' | 'today' | 'future';
  icon: string;
  challenge: string;
  /** Texto del pasaje / versículo. */
  passage: string;
  /** Cita bíblica (p. ej. «Lucas 2:6»). */
  reference: string;
  evidenceType: EvidenceType;
  customizedByAdmin: boolean;
  evidenceCount: number;
}

export interface AdminDayUpdate {
  challenge?: string;
  passage?: string;
  reference?: string;
  evidenceType?: EvidenceType;
}

export interface AdminLivesUpdate {
  delta?: number;
  lives?: number;
  allowBonus?: boolean;
  restoreLostSpheres?: boolean;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  details: string | null;
  createdAt: string;
}

export interface AdminParticipantDetail extends Omit<AdminParticipantRow, 'position'> {
  days: AdminDay[];
}
