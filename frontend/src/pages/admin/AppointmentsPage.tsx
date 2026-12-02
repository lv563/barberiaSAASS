import { useEffect, useState } from "react";
import { AppointmentsApi } from "../../api/endpoints";
import { AppointmentStatusLabel, type Appointment } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { getApiErrorMessage } from "../../api/client";
import { formatShortDate, formatTime12h, getCurrentWeekDates, todayDateOnly } from "../../utils/time";

const WEEKDAY_SHORT = ["D", "L", "M", "X", "J", "V", "S"];

function statusBadgeClass(status: number) {
  if (status === 0) return "bg-gold/10 text-gold";
  if (status === 1) return "bg-green-500/10 text-green-400";
  return "bg-red-500/10 text-red-400";
}

function AppointmentCard({
  a,
  onCancel,
  onComplete,
  extra,
}: {
  a: Appointment;
  onCancel?: (id: string) => void;
  onComplete?: (id: string) => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-white">{a.customerName}</p>
          <p className="text-xs text-gray-400">{a.customerPhone}</p>
          <p className="mt-1 flex items-center gap-2 text-xs text-gray-400">
            <span>{formatShortDate(a.date)}</span>
            <span>· {formatTime12h(a.startTime)}</span>
            {a.price > 0 && <span className="text-gold">· ${a.price}</span>}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(a.status)}`}>
          {AppointmentStatusLabel[a.status]}
        </span>
      </div>
      {(onComplete || onCancel) && a.status === 0 && (
        <div className="mt-2 flex gap-2">
          {onComplete && (
            <button
              onClick={() => onComplete(a.id)}
              className="flex-1 rounded-lg border border-green-500/30 py-1.5 text-xs font-medium text-green-400 active:bg-green-500/10"
            >
              Completar
            </button>
          )}
          {onCancel && (
            <button
              onClick={() => onCancel(a.id)}
              className="flex-1 rounded-lg border border-red-500/30 py-1.5 text-xs font-medium text-red-400 active:bg-red-500/10"
            >
              Cancelar
            </button>
          )}
        </div>
      )}
      {extra}
    </div>
  );
}

function ReassignRow({ appointment, onDone }: { appointment: Appointment; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayDateOnly());
  const [time, setTime] = useState(appointment.startTime);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSaving(true);
    setError(null);
    try {
      await AppointmentsApi.reschedule(appointment.id, date, time);
      onDone();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo reasignar."));
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-2 w-full rounded-lg bg-gold py-1.5 text-xs font-medium text-black active:opacity-80"
      >
        Reasignar a otro día
      </button>
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex gap-1.5">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-gold"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white outline-none focus:border-gold"
        />
      </div>
      <button
        onClick={submit}
        disabled={saving}
        className="w-full rounded-lg bg-gold py-1.5 text-xs font-medium text-black disabled:opacity-50"
      >
        {saving ? "Guardando..." : "Confirmar nuevo horario"}
      </button>
    </div>
  );
}

function NewAppointmentSheet({ defaultDate, onClose, onCreated }: { defaultDate: string; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ customerName: "", customerPhone: "", date: defaultDate, startTime: "", price: "" });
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
      onCreated();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo anotar la cita."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="absolute inset-0 z-20 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="w-full rounded-t-3xl border-t border-white/10 bg-[#161616] p-4 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
        <p className="mb-3 text-sm font-semibold text-gold">Anotar cliente</p>
        {error && <p className="mb-2 text-xs text-red-400">{error}</p>}
        <div className="flex flex-col gap-2">
          <input
            placeholder="Nombre del cliente"
            value={form.customerName}
            onChange={(e) => setForm((p) => ({ ...p, customerName: e.target.value }))}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-gold"
          />
          <input
            placeholder="Teléfono"
            value={form.customerPhone}
            onChange={(e) => setForm((p) => ({ ...p, customerPhone: e.target.value }))}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-gold"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-gold"
            />
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
              className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-gold"
            />
          </div>
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="Precio (opcional)"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white outline-none focus:border-gold"
          />
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 py-2.5 text-sm text-gray-300"
          >
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 rounded-xl bg-gold py-2.5 text-sm font-medium text-black disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar cita"}
          </button>
        </div>
      </div>
    </div>
  );
}

type Tab = "semana" | "pendientes" | "buscar";

export function AppointmentsPage() {
  const week = useState(() => getCurrentWeekDates())[0];
  const today = todayDateOnly();

  const [tab, setTab] = useState<Tab>("semana");
  const [selectedDate, setSelectedDate] = useState(week.includes(today) ? today : week[0]);
  const [dayAppointments, setDayAppointments] = useState<Appointment[]>([]);
  const [overdue, setOverdue] = useState<Appointment[]>([]);
  const [searchName, setSearchName] = useState("");
  const [searchResults, setSearchResults] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewSheet, setShowNewSheet] = useState(false);

  async function loadDay(date: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await AppointmentsApi.getAll({ date });
      setDayAppointments(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron cargar las citas."));
    } finally {
      setLoading(false);
    }
  }

  async function loadOverdue() {
    setLoading(true);
    setError(null);
    try {
      const res = await AppointmentsApi.getOverdue();
      setOverdue(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron cargar las pendientes."));
    } finally {
      setLoading(false);
    }
  }

  async function runSearch() {
    if (!searchName.trim()) {
      setSearchResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await AppointmentsApi.getAll({ customerName: searchName });
      setSearchResults(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "semana") loadDay(selectedDate);
    if (tab === "pendientes") loadOverdue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, selectedDate]);

  async function handleCancel(id: string) {
    if (!confirm("¿Cancelar esta cita?")) return;
    await AppointmentsApi.cancel(id);
    await loadDay(selectedDate);
  }

  async function handleComplete(id: string) {
    await AppointmentsApi.complete(id);
    await loadDay(selectedDate);
  }

  return (
    <AdminLayout>
      <div className="mx-auto w-full max-w-[400px]">
        <div className="overflow-hidden rounded-[2.5rem] border-4 border-white/10 bg-[#0d0d0d] shadow-2xl">
          {/* Status bar / notch */}
          <div className="relative flex items-center justify-center bg-[#0d0d0d] pt-3 pb-1">
            <div className="h-5 w-28 rounded-full bg-black" />
          </div>

          <div className="relative flex h-[640px] flex-col">
            {/* Header */}
            <div className="px-4 pb-2 pt-1">
              <h2 className="text-lg font-semibold text-white">Citas</h2>
              <p className="text-xs text-gray-500">
                Semana del {formatShortDate(week[0])} al {formatShortDate(week[6])}
              </p>
            </div>

            {/* Segmented tabs */}
            <div className="mx-4 mb-3 flex rounded-xl bg-white/5 p-1">
              {([
                ["semana", "Semana"],
                ["pendientes", `Pendientes${overdue.length > 0 ? ` (${overdue.length})` : ""}`],
                ["buscar", "Buscar"],
              ] as [Tab, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                    tab === key ? "bg-gold text-black" : "text-gray-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {error && <p className="mb-2 px-4 text-xs text-red-400">{error}</p>}

            <div className="flex-1 overflow-y-auto px-4 pb-24">
              {tab === "semana" && (
                <>
                  <div className="mb-3 flex justify-between gap-1">
                    {week.map((date, i) => {
                      const isSelected = date === selectedDate;
                      const isToday = date === today;
                      return (
                        <button
                          key={date}
                          onClick={() => setSelectedDate(date)}
                          className={`flex flex-1 flex-col items-center rounded-xl py-2 text-xs ${
                            isSelected ? "bg-gold text-black" : isToday ? "bg-white/10 text-gold" : "text-gray-400"
                          }`}
                        >
                          <span>{WEEKDAY_SHORT[i]}</span>
                          <span className="mt-0.5 font-semibold">{date.slice(8, 10)}</span>
                        </button>
                      );
                    })}
                  </div>

                  {loading ? (
                    <p className="text-center text-sm text-gray-400">Cargando...</p>
                  ) : dayAppointments.length === 0 ? (
                    <p className="text-center text-sm text-gray-400">Sin citas agendadas para este día.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {dayAppointments.map((a) => (
                        <AppointmentCard key={a.id} a={a} onCancel={handleCancel} onComplete={handleComplete} />
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === "pendientes" && (
                <>
                  <p className="mb-2 text-xs text-gray-500">
                    Citas pendientes cuya fecha ya pasó. Reasígnalas a un nuevo día.
                  </p>
                  {loading ? (
                    <p className="text-center text-sm text-gray-400">Cargando...</p>
                  ) : overdue.length === 0 ? (
                    <p className="text-center text-sm text-gray-400">No tienes citas pendientes atrasadas.</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {overdue.map((a) => (
                        <AppointmentCard
                          key={a.id}
                          a={a}
                          extra={<ReassignRow appointment={a} onDone={loadOverdue} />}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === "buscar" && (
                <>
                  <div className="mb-3 flex gap-2">
                    <input
                      placeholder="Buscar por nombre"
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && runSearch()}
                      className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-gold"
                    />
                    <button onClick={runSearch} className="rounded-xl bg-gold px-3 py-2 text-sm font-medium text-black">
                      Ir
                    </button>
                  </div>
                  {loading ? (
                    <p className="text-center text-sm text-gray-400">Cargando...</p>
                  ) : searchResults.length === 0 ? (
                    <p className="text-center text-sm text-gray-400">
                      {searchName ? "Sin resultados." : "Escribe un nombre para buscar."}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {searchResults.map((a) => (
                        <AppointmentCard key={a.id} a={a} onCancel={handleCancel} onComplete={handleComplete} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Floating action button */}
            <button
              onClick={() => setShowNewSheet(true)}
              className="absolute bottom-6 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold text-xl font-semibold text-black shadow-lg active:scale-95"
            >
              +
            </button>

            {showNewSheet && (
              <NewAppointmentSheet
                defaultDate={selectedDate}
                onClose={() => setShowNewSheet(false)}
                onCreated={() => {
                  if (tab === "semana") loadDay(selectedDate);
                }}
              />
            )}
          </div>

          {/* Home indicator */}
          <div className="flex justify-center bg-[#0d0d0d] py-2">
            <div className="h-1 w-24 rounded-full bg-white/20" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
