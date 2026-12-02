import { useEffect, useState } from "react";
import { AppointmentsApi } from "../../api/endpoints";
import { AppointmentStatusLabel, type Appointment } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { getApiErrorMessage } from "../../api/client";
import { formatTime12h, nextDateForWeekday, todayDateOnly, weekdayLabel } from "../../utils/time";

function statusBadgeClass(status: number) {
  if (status === 0) return "bg-gold/10 text-gold";
  if (status === 1) return "bg-green-500/10 text-green-400";
  return "bg-red-500/10 text-red-400";
}

function AppointmentRow({
  a,
  onCancel,
  onComplete,
}: {
  a: Appointment;
  onCancel: (id: string) => void;
  onComplete: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 px-4 py-3 first:border-t-0">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="min-w-0 truncate text-white">{a.customerName}</span>
        <span className="shrink-0 text-sm text-gray-400">{a.customerPhone}</span>
        <span className="shrink-0 text-sm text-gray-400">{formatTime12h(a.startTime)}</span>
        {a.price > 0 && <span className="shrink-0 text-sm text-gold">${a.price}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs ${statusBadgeClass(a.status)}`}>
          {AppointmentStatusLabel[a.status]}
        </span>
        {a.status === 0 && (
          <>
            <button
              onClick={() => onComplete(a.id)}
              className="rounded-lg border border-green-500/30 px-3 py-1 text-xs text-green-400 hover:bg-green-500/10"
            >
              Completar
            </button>
            <button
              onClick={() => onCancel(a.id)}
              className="rounded-lg border border-red-500/30 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10"
            >
              Cancelar
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function DayCard({
  dayOfWeek,
  onCancel,
  onComplete,
  refreshToken,
  onCountLoaded,
}: {
  dayOfWeek: number;
  onCancel: (id: string) => Promise<void>;
  onComplete: (id: string) => Promise<void>;
  refreshToken: number;
  onCountLoaded: (dayOfWeek: number, count: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loading, setLoading] = useState(false);
  const date = nextDateForWeekday(dayOfWeek);
  const isToday = date === todayDateOnly();

  async function load() {
    setLoading(true);
    try {
      const res = await AppointmentsApi.getAll({ date });
      const active = res.data.filter((a) => a.status !== 2);
      setAppointments(res.data);
      onCountLoaded(dayOfWeek, active.length);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshToken]);

  const pendingCount = appointments?.filter((a) => a.status === 0).length ?? 0;

  return (
    <div
      className={`overflow-hidden rounded-xl border transition-colors ${
        isToday ? "border-gold/40 bg-gold/[0.04]" : "border-white/10 bg-charcoal"
      }`}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left hover:bg-white/5"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="whitespace-nowrap font-medium text-white">{weekdayLabel(dayOfWeek)}</span>
          {isToday && (
            <span className="whitespace-nowrap rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold">
              Hoy
            </span>
          )}
          <span className="whitespace-nowrap text-sm text-gray-500">{date}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {appointments && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                pendingCount > 0 ? "bg-gold/10 text-gold" : "bg-white/5 text-gray-500"
              }`}
            >
              {pendingCount > 0 ? `${pendingCount} pendiente${pendingCount > 1 ? "s" : ""}` : "libre"}
            </span>
          )}
          <span className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
        </div>
      </button>
      {open && (
        <div className="border-t border-white/10 bg-black/20">
          {loading ? (
            <p className="px-4 py-4 text-sm text-gray-400">Cargando...</p>
          ) : appointments && appointments.length > 0 ? (
            appointments.map((a) => (
              <AppointmentRow key={a.id} a={a} onCancel={onCancel} onComplete={onComplete} />
            ))
          ) : (
            <p className="px-4 py-4 text-sm text-gray-400">Sin citas agendadas para este día.</p>
          )}
        </div>
      )}
    </div>
  );
}

function NewAppointmentForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customerName: "", customerPhone: "", date: todayDateOnly(), startTime: "", price: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!form.customerName.trim() || !form.customerPhone.trim() || !form.date || !form.startTime) {
      setError("Nombre, teléfono, fecha y hora son obligatorios.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await AppointmentsApi.createManual(
        form.customerName.trim(),
        form.customerPhone.trim(),
        form.date,
        form.startTime,
        form.price ? Number(form.price) : undefined
      );
      setForm({ customerName: "", customerPhone: "", date: todayDateOnly(), startTime: "", price: "" });
      setOpen(false);
      onCreated();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo anotar la cita."));
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black hover:opacity-90"
      >
        + Nueva cita
      </button>
    );
  }

  return (
    <div className="mb-6 rounded-2xl border border-gold/20 bg-gold/[0.04] p-4">
      <p className="mb-3 text-sm font-medium text-gold">Anotar cliente</p>
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <input
          placeholder="Nombre del cliente"
          value={form.customerName}
          onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
        <input
          placeholder="Teléfono"
          value={form.customerPhone}
          onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
        <input
          type="time"
          value={form.startTime}
          onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
          className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
        <input
          type="number"
          min={0}
          step="0.01"
          placeholder="Precio (opcional)"
          value={form.price}
          onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
          className="w-36 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
        />
      </div>
      <div className="mt-3 flex gap-2">
        <button
          onClick={submit}
          disabled={saving}
          className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar cita"}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const [counts, setCounts] = useState<Record<number, number>>({});

  const isSearching = customerName.trim().length > 0;

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await AppointmentsApi.getAll({ customerName: customerName || undefined });
      setAppointments(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron cargar las citas."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isSearching) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSearching]);

  async function handleCancel(id: string) {
    if (!confirm("¿Cancelar esta cita?")) return;
    await AppointmentsApi.cancel(id);
    if (isSearching) await load();
    setRefreshToken((t) => t + 1);
  }

  async function handleComplete(id: string) {
    await AppointmentsApi.complete(id);
    if (isSearching) await load();
    setRefreshToken((t) => t + 1);
  }

  const totalPending = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-white">Gestión de citas</h2>
        {!isSearching && (
          <span className="text-sm text-gray-400">{totalPending} pendientes esta semana</span>
        )}
      </div>

      <div className="mb-6">
        <NewAppointmentForm
          onCreated={() => {
            setRefreshToken((t) => t + 1);
            if (isSearching) load();
          }}
        />
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <input
          placeholder="Buscar por nombre"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
        />
        {isSearching && (
          <button
            onClick={load}
            className="rounded-lg bg-gold px-4 py-2 font-medium text-black hover:opacity-90"
          >
            Buscar
          </button>
        )}
      </div>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {isSearching ? (
        loading ? (
          <p className="text-gray-400">Cargando...</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-charcoal">
            {appointments.length === 0 ? (
              <p className="px-4 py-6 text-center text-gray-400">No hay citas.</p>
            ) : (
              appointments.map((a) => (
                <AppointmentRow key={a.id} a={a} onCancel={handleCancel} onComplete={handleComplete} />
              ))
            )}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Despliega un día para ver y gestionar sus citas
          </p>
          {[0, 1, 2, 3, 4, 5, 6].map((d) => (
            <DayCard
              key={d}
              dayOfWeek={d}
              onCancel={handleCancel}
              onComplete={handleComplete}
              refreshToken={refreshToken}
              onCountLoaded={(day, count) => setCounts((prev) => ({ ...prev, [day]: count }))}
            />
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
