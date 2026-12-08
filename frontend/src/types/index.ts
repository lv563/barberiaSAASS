export type AppointmentStatus = 0 | 1 | 2; // Pending | Completed | Cancelled

export const AppointmentStatusLabel: Record<AppointmentStatus, string> = {
  0: "Pendiente",
  1: "Completada",
  2: "Cancelada",
};

export interface AvailableSlot {
  startTime: string;
  endTime: string;
}

export interface DayAvailability {
  date: string;
  isAvailable: boolean;
  slots: AvailableSlot[];
  price: number;
}

export interface MonthAvailability {
  date: string;
  isAvailable: boolean;
  hasAnySlot: boolean;
  price: number;
}

export interface Appointment {
  id: string;
  customerName: string;
  customerPhone: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  price: number;
  createdAt: string;
}

export interface AppointmentStats {
  total: number;
  pending: number;
  completed: number;
  cancelled: number;
  todayAppointments: Appointment[];
}

export interface WorkingHour {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  isActive: boolean;
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
  price: number;
}

export interface DatePriceOverride {
  id: string;
  date: string;
  price: number;
}

export interface BlockedDate {
  id: string;
  date: string;
  reason: string | null;
}

export interface BlockedTimeSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}

export interface AppointmentSettings {
  slotDurationMinutes: number;
}

export type BarberStatus = 0 | 1 | 2; // Pending | Approved | Disabled

export const BarberStatusLabel: Record<BarberStatus, string> = {
  0: "Pendiente",
  1: "Aprobado",
  2: "Deshabilitado",
};

export interface DailyCount {
  date: string;
  count: number;
}

export interface BarberSummary {
  id: string;
  businessName: string;
  slug: string;
  username: string;
  email: string | null;
  status: BarberStatus;
  createdAt: string;
  isOnTrial: boolean;
  subscriptionDueDate: string | null;
  clientCount: number;
  appointmentCount: number;
  totalRevenue: number;
  lastActivityAt: string | null;
  recentActivity: DailyCount[];
  avgAppointmentsPerDay: number;
  avgAppointmentsPerWeek: number;
  avgAppointmentsPerMonth: number;
}

export interface PlatformOverview {
  totalBarbers: number;
  pendingBarbers: number;
  approvedBarbers: number;
  disabledBarbers: number;
  barbersOnTrial: number;
  totalAppointments: number;
  totalRevenue: number;
}

