import { apiClient } from "./client";
import type {
  Appointment,
  AppointmentSettings,
  AppointmentStats,
  BarberSummary,
  BlockedDate,
  BlockedTimeSlot,
  Client,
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
  login: (username: string, password: string) =>
    apiClient.post<{ token: string; username: string; businessName: string; slug: string; expiresAt: string }>(
      "/barber-auth/login",
      { username, password }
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
  getStats: () => apiClient.get<AppointmentStats>("/appointments/stats"),
  cancel: (id: string) => apiClient.post(`/appointments/${id}/cancel`),
  complete: (id: string) => apiClient.post(`/appointments/${id}/complete`),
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

export const CustomersApi = {
  getAll: () => apiClient.get<Client[]>("/customers"),
  getAppointments: (phone: string) => apiClient.get<Appointment[]>(`/customers/${encodeURIComponent(phone)}/appointments`),
  upsert: (phone: string, name: string, isTrial: boolean, lastPaymentDate: string | null, notes: string | null) =>
    apiClient.put<Client>("/customers", { phone, name, isTrial, lastPaymentDate, notes }),
};
