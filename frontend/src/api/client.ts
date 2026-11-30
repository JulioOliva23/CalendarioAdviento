import type {
  AppConfig,
  CalendarState,
  CreateParticipantPayload,
  DayDetail,
  Participant,
  SubmitEvidencePayload,
  SubmitResult,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000/api';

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
  createParticipant: (body: CreateParticipantPayload) =>
    request<Participant>('/participants', { method: 'POST', body: JSON.stringify(body) }),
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
