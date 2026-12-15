import { apiClient } from "./client";
import type {
  Appointment,
  AppointmentSettings,
  AppointmentStats,
  BarberSummary,
  BlockedDate,
  BlockedTimeSlot,
  DatePriceOverride,
  DayAvailability,
  MonthAvailability,
  PlatformOverview,
  WorkingHour,
} from "../types";

export const SuperAdminAuthApi = {
  login: (username: string, password: string) =>
    apiClient.post<{ token: string; username: string; expiresAt: string }>("/auth/login", {
      username,
      password,
    }),
};

export const BarberAuthApi = {
  register: (businessName: string, username: string, password: string, email?: string) =>
    apiClient.post<{ message: string }>("/barber-auth/register", { businessName, username, password, email }),
  availableUsers: () =>
    apiClient.get<{ username: string; businessName: string }[]>("/barber-auth/available-users"),
  login: (username: string) =>
    apiClient.post<{ token: string; username: string; businessName: string; slug: string; expiresAt: string }>(
      "/barber-auth/login",
      { username }
    ),
};

export const SuperAdminApi = {
  getOverview: () => apiClient.get<PlatformOverview>("/super-admin/overview"),
  getBarbers: () => apiClient.get<BarberSummary[]>("/super-admin/barbers"),
  approve: (id: string) => apiClient.post(`/super-admin/barbers/${id}/approve`),
  disable: (id: string) => apiClient.post(`/super-admin/barbers/${id}/disable`),
  enable: (id: string) => apiClient.post(`/super-admin/barbers/${id}/enable`),
  updateSubscription: (id: string, isOnTrial: boolean, subscriptionDueDate: string | null) =>
    apiClient.put<BarberSummary>(`/super-admin/barbers/${id}/subscription`, { isOnTrial, subscriptionDueDate }),
  resetPassword: (id: string, newPassword: string) =>
    apiClient.post(`/super-admin/barbers/${id}/reset-password`, { newPassword }),
};

export const PublicBarberApi = {
  get: (slug: string) => apiClient.get<{ businessName: string; slug: string }>(`/b/${slug}`),
};

export const AvailabilityApi = {
  getDay: (slug: string, date: string) =>
    apiClient.get<DayAvailability>(`/b/${slug}/availability/day`, { params: { date } }),
  getMonth: (slug: string, year: number, month: number) =>
    apiClient.get<MonthAvailability[]>(`/b/${slug}/availability/month`, { params: { year, month } }),
};

export const AppointmentsApi = {
  create: (slug: string, customerName: string, customerPhone: string, date: string, startTime: string) =>
    apiClient.post<Appointment>(`/b/${slug}/appointments`, { customerName, customerPhone, date, startTime }),
  createManual: (customerName: string, customerPhone: string, date: string, startTime: string, price?: number) =>
    apiClient.post<Appointment>("/appointments", { customerName, customerPhone, date, startTime, price }),
  getAll: (params: { customerName?: string; date?: string }) =>
    apiClient.get<Appointment[]>("/appointments", { params }),
  getUpcoming: () => apiClient.get<Appointment[]>("/appointments/upcoming"),
  getOverdue: () => apiClient.get<Appointment[]>("/appointments/overdue"),
  getStats: () => apiClient.get<AppointmentStats>("/appointments/stats"),
  cancel: (id: string) => apiClient.post(`/appointments/${id}/cancel`),
  complete: (id: string) => apiClient.post(`/appointments/${id}/complete`),
  reschedule: (id: string, date: string, startTime: string) =>
    apiClient.post<Appointment>(`/appointments/${id}/reschedule`, { date, startTime }),
};

export const ScheduleApi = {
  getWorkingHours: () => apiClient.get<WorkingHour[]>("/schedule/working-hours"),
  updateWorkingHour: (payload: WorkingHour) => apiClient.put<WorkingHour>("/schedule/working-hours", payload),

  getSettings: () => apiClient.get<AppointmentSettings>("/schedule/settings"),
  updateSettings: (slotDurationMinutes: number) =>
    apiClient.put<AppointmentSettings>("/schedule/settings", { slotDurationMinutes }),

  getBlockedDates: () => apiClient.get<BlockedDate[]>("/schedule/blocked-dates"),
  addBlockedDate: (date: string, reason?: string) =>
    apiClient.post<BlockedDate>("/schedule/blocked-dates", { date, reason }),
  removeBlockedDate: (id: string) => apiClient.delete(`/schedule/blocked-dates/${id}`),

  getBlockedSlots: () => apiClient.get<BlockedTimeSlot[]>("/schedule/blocked-slots"),
  addBlockedSlot: (date: string, startTime: string, endTime: string, reason?: string) =>
    apiClient.post<BlockedTimeSlot>("/schedule/blocked-slots", { date, startTime, endTime, reason }),
  removeBlockedSlot: (id: string) => apiClient.delete(`/schedule/blocked-slots/${id}`),

  getPriceOverrides: () => apiClient.get<DatePriceOverride[]>("/schedule/price-overrides"),
  setPriceOverride: (date: string, price: number) =>
    apiClient.post<DatePriceOverride>("/schedule/price-overrides", { date, price }),
  removePriceOverride: (id: string) => apiClient.delete(`/schedule/price-overrides/${id}`),
};
