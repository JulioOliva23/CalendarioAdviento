import type {
  AppConfig,
  CalendarState,
  AdminAuditLog,
  AdminDayUpdate,
  AdminEditableDay,
  AdminLivesUpdate,
  AdminOverview,
  AdminParticipantDetail,
  DayDetail,
  Leaderboard,
  LoginPayload,
  LoginResult,
  Participant,
  SubmitEvidencePayload,
  SubmitResult,
} from './types';

/**
 * URL base de la API, tomada de VITE_API_URL en tiempo de build.
 * Acepta una URL completa (https://api.example.com/api) o sólo el host
 * (adviento-backend.onrender.com, como lo inyecta Render); en ese caso añade https:// y /api.
 */
export function resolveApiUrl(raw: string | undefined): string | null {
  const value = raw?.trim().replace(/\/+$/, '');
  if (!value) return null;
  const withScheme = /^https?:\/\//.test(value) ? value : `https://${value}`;
  return /\/api$/.test(withScheme) ? withScheme : `${withScheme}/api`;
}

const BASE_URL = resolveApiUrl(import.meta.env.VITE_API_URL as string | undefined);
if (!BASE_URL) console.error('Falta VITE_API_URL: copia frontend/.env.example a frontend/.env');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Fecha simulada activa (la fija el simulador); se envía en cada petición. */
let simulatedNow: string | null = null;
export function setSimulatedNow(value: string | null) {
  simulatedNow = value;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (simulatedNow) headers.set('X-Simulated-Now', simulatedNow);

  if (!BASE_URL) {
    throw new ApiError(0, 'La aplicación no tiene configurada la URL de la API (VITE_API_URL).');
  }
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. ¿Está la API encendida?');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = data?.message ?? res.statusText;
    throw new ApiError(res.status, Array.isArray(raw) ? raw.join('. ') : String(raw));
  }
  return data as T;
}

export const api = {
  config: () => request<AppConfig>('/config'),
  login: (body: LoginPayload) =>
    request<LoginResult>('/participants/login', { method: 'POST', body: JSON.stringify(body) }),
  leaderboard: (me?: string | null) =>
    request<Leaderboard>(`/leaderboard${me ? `?me=${encodeURIComponent(me)}` : ''}`),
  getParticipant: (id: string) => request<Participant>(`/participants/${id}`),
  calendar: (id: string) => request<CalendarState>(`/participants/${id}/calendar`),
  day: (id: string, day: number) => request<DayDetail>(`/participants/${id}/days/${day}`),
  markRead: (id: string, day: number) =>
    request<DayDetail>(`/participants/${id}/days/${day}/read`, { method: 'POST' }),
  submitEvidence: (id: string, day: number, body: SubmitEvidencePayload) =>
    request<SubmitResult>(`/participants/${id}/days/${day}/evidence`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  newStreak: (id: string) => request<Participant>(`/participants/${id}/new-streak`, { method: 'POST' }),
  resetProgress: (id: string) => request<Participant>(`/participants/${id}/progress`, { method: 'DELETE' }),
};

/** Panel de administración: cada petición lleva la clave en la cabecera x-admin-key. */
export const adminApi = {
  check: (key: string) => request<{ ok: true }>('/admin/check', { headers: { 'X-Admin-Key': key } }),
  overview: (key: string) => request<AdminOverview>('/admin/overview', { headers: { 'X-Admin-Key': key } }),
  participant: (key: string, id: string) =>
    request<AdminParticipantDetail>(`/admin/participants/${id}`, { headers: { 'X-Admin-Key': key } }),
  setSimulation: (key: string, id: string, canSimulate: boolean) =>
    request<Participant>(`/admin/participants/${id}/simulation`, {
      method: 'PATCH',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify({ canSimulate }),
    }),
  changeLives: (key: string, id: string, delta: number) =>
    request<Participant>(`/admin/participants/${id}/lives`, {
      method: 'PATCH',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify({ delta }),
    }),
  remove: (key: string, id: string) =>
    request<void>(`/admin/participants/${id}`, { method: 'DELETE', headers: { 'X-Admin-Key': key } }),
  // ---- /admin2 (Centro de Control Avanzado)
  updateLives: (key: string, id: string, body: AdminLivesUpdate) =>
    request<Participant & { restoredSpheres: number }>(`/admin/participants/${id}/lives`, {
      method: 'PATCH',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify(body),
    }),
  setStreak: (key: string, id: string, body: { streak?: number; restoreFromCompleted?: boolean }) =>
    request<Participant & { previousStreak: number }>(`/admin/participants/${id}/streak`, {
      method: 'PATCH',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify(body),
    }),
  bulkAddLife: (key: string, allowBonus = false) =>
    request<{ total: number; updated: number }>('/admin/participants/lives/bulk', {
      method: 'POST',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify({ allowBonus }),
    }),
  days: (key: string) => request<AdminEditableDay[]>('/admin/days', { headers: { 'X-Admin-Key': key } }),
  updateDay: (key: string, day: number, body: AdminDayUpdate) =>
    request<AdminEditableDay>(`/admin/days/${day}`, {
      method: 'PATCH',
      headers: { 'X-Admin-Key': key },
      body: JSON.stringify(body),
    }),
  auditLogs: (key: string) => request<AdminAuditLog[]>('/admin/audit-logs', { headers: { 'X-Admin-Key': key } }),
};
