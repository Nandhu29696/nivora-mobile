/** React Query hooks for the Health & Wellness Agent (backend: app/api/v1/health.py). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from './api';

export type HealthProfile = {
  enabled: boolean;
  consented_at: string | null;
  water_goal_ml: number;
  sleep_goal_min: number;
  exercise_goal_min: number;
  include_in_brief: boolean;
  ai_tips: boolean;
};

export type LogKind = 'water' | 'meal' | 'sleep' | 'exercise' | 'weight' | 'mood';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type HealthLog = {
  id: string;
  kind: LogKind;
  logged_at: string;
  amount: number | null;
  meal_slot: MealSlot | null;
  note: string | null;
  data: Record<string, unknown>;
};

export type Dose = {
  id: string;
  medication_id: string;
  name: string;
  dose: string | null;
  scheduled_at: string;
  status: 'pending' | 'taken' | 'skipped' | 'missed';
  taken_at: string | null;
};

export type Appointment = {
  id: string;
  title: string;
  starts_at: string;
  place: string | null;
  notes: string | null;
  status: 'upcoming' | 'done' | 'cancelled';
};

export type Tip = { key: string; title: string; why: string };

export type HealthToday = {
  date: string;
  goals: HealthProfile;
  water_ml: number;
  exercise_min: number;
  sleep_min: number | null;
  meals: HealthLog[];
  doses: Dose[];
  tips: Tip[];
  disclaimer: string;
  appointments: Appointment[];
  refills: string[];
};

export type HealthDay = { date: string; water_ml: number; exercise_min: number; sleep_min: number | null };

export type DayMark = { date: string; status: 'taken' | 'late' | 'missed' | 'skipped' | 'pending' | 'none' };

export type Medication = {
  id: string;
  name: string;
  dose: string | null;
  times: string[];
  weekdays: number[];
  start_date: string;
  end_date: string | null;
  pills_left: number | null;
  refill_at: number | null;
  missed_alert: boolean;
  active: boolean;
  needs_refill: boolean;
  last_7_days: DayMark[];
};

export type LogInput = {
  kind: LogKind;
  amount?: number;
  meal_slot?: MealSlot;
  note?: string;
  logged_at?: string;
  sleep_start?: string;
  quality?: number;
};

export type MedicationInput = {
  name: string;
  dose?: string | null;
  times: string[];
  weekdays?: number[];
  end_date?: string | null;
  pills_left?: number | null;
  refill_at?: number | null;
  missed_alert?: boolean;
};

const KEYS = ['health'];

function useRefresh() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: KEYS }), qc.invalidateQueries({ queryKey: ['brief'] })]);
}

export function useHealthProfile() {
  return useQuery({
    queryKey: ['health', 'profile'],
    queryFn: () => api.get<HealthProfile>('/api/v1/health/profile').then((r) => r.data),
  });
}

export function useUpdateHealthProfile() {
  const refresh = useRefresh();
  return useMutation({
    meta: {
      success: (v: Partial<HealthProfile>) =>
        v.enabled === true ? 'Health agent turned on' : v.enabled === false ? 'Health agent turned off' : 'Saved',
    },
    mutationFn: (body: Partial<HealthProfile>) => api.put<HealthProfile>('/api/v1/health/profile', body).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useHealthToday(enabled: boolean) {
  return useQuery({
    queryKey: ['health', 'today'],
    queryFn: () => api.get<HealthToday>('/api/v1/health/today').then((r) => r.data),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useHealthWeek(enabled: boolean) {
  return useQuery({
    queryKey: ['health', 'week'],
    queryFn: () => api.get<HealthDay[]>('/api/v1/health/week').then((r) => r.data),
    enabled,
  });
}

const LOGGED: Record<LogKind, string> = {
  water: 'Water logged', meal: 'Meal logged', sleep: 'Sleep logged', exercise: 'Exercise logged',
  weight: 'Weight logged', mood: 'Mood logged',
};

export function useAddLog() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: (v: LogInput) => (v.kind === 'water' && v.amount ? `+${v.amount} ml water` : LOGGED[v.kind]) },
    mutationFn: (body: LogInput) => api.post<HealthLog>('/api/v1/health/logs', body).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useDeleteLog() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: 'Entry removed' },
    mutationFn: (id: string) => api.delete(`/api/v1/health/logs/${id}`),
    onSuccess: refresh,
  });
}

export function useMarkDose() {
  const refresh = useRefresh();
  return useMutation({
    meta: {
      success: (v: { status: Dose['status'] }) =>
        v.status === 'taken' ? 'Marked as taken' : v.status === 'skipped' ? 'Dose skipped' : 'Dose reset',
    },
    mutationFn: ({ id, status }: { id: string; status: 'taken' | 'skipped' | 'pending' }) =>
      api.post<Dose>(`/api/v1/health/doses/${id}`, { status }).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useMedications(enabled: boolean) {
  return useQuery({
    queryKey: ['health', 'medications'],
    queryFn: () => api.get<Medication[]>('/api/v1/health/medications').then((r) => r.data),
    enabled,
  });
}

export function useAddMedication() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: (v: MedicationInput) => `${v.name} added` },
    mutationFn: (body: MedicationInput) => api.post<Medication>('/api/v1/health/medications', body).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useUpdateMedication() {
  const refresh = useRefresh();
  return useMutation({
    meta: {
      success: (v: { changes: Partial<MedicationInput> & { active?: boolean } }) =>
        v.changes.active === false ? 'Medicine paused' : v.changes.active === true ? 'Medicine resumed' : 'Medicine updated',
    },
    mutationFn: ({ id, changes }: { id: string; changes: Partial<MedicationInput> & { active?: boolean } }) =>
      api.patch<Medication>(`/api/v1/health/medications/${id}`, changes).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useDeleteMedication() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: 'Medicine removed' },
    mutationFn: (id: string) => api.delete(`/api/v1/health/medications/${id}`),
    onSuccess: refresh,
  });
}

export function useAppointments(enabled: boolean) {
  return useQuery({
    queryKey: ['health', 'appointments'],
    queryFn: () => api.get<Appointment[]>('/api/v1/health/appointments').then((r) => r.data),
    enabled,
  });
}

export function useAddAppointment() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: 'Appointment added' },
    mutationFn: (body: { title: string; starts_at: string; place?: string; notes?: string }) =>
      api.post<Appointment>('/api/v1/health/appointments', body).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useUpdateAppointment() {
  const refresh = useRefresh();
  return useMutation({
    meta: {
      success: (v: { changes: Partial<Appointment> }) =>
        v.changes.status === 'done' ? 'Marked as done' : v.changes.status === 'cancelled' ? 'Appointment cancelled' : 'Appointment updated',
    },
    mutationFn: ({ id, changes }: { id: string; changes: Partial<Appointment> }) =>
      api.patch<Appointment>(`/api/v1/health/appointments/${id}`, changes).then((r) => r.data),
    onSuccess: refresh,
  });
}

export function useDeleteAppointment() {
  const refresh = useRefresh();
  return useMutation({
    meta: { success: 'Appointment removed' },
    mutationFn: (id: string) => api.delete(`/api/v1/health/appointments/${id}`),
    onSuccess: refresh,
  });
}

// ---- small helpers shared by the screens ----

export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export function minutesText(min: number | null | undefined): string {
  if (min == null) return '–';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} h${m ? ` ${m} m` : ''}` : `${m} min`;
}

export function litres(ml: number): string {
  return `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 2).replace(/0$/, '')} L`;
}

export function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Bed and wake "HH:MM" typed today -> ISO times: wake is the latest past time, bed before it. */
export function sleepWindow(bed: string, wake: string, now = new Date()): { start: string; end: string } | null {
  if (!HHMM.test(bed) || !HHMM.test(wake)) return null;
  const [wh, wm] = wake.split(':').map(Number);
  const [bh, bm] = bed.split(':').map(Number);
  const end = new Date(now);
  end.setHours(wh, wm, 0, 0);
  if (end > now) end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setHours(bh, bm, 0, 0);
  if (start >= end) start.setDate(start.getDate() - 1);
  return { start: start.toISOString(), end: end.toISOString() };
}
