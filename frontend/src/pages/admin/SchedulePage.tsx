import { useEffect, useRef, useState } from "react";
import { ScheduleApi } from "../../api/endpoints";
import type { BlockedDate, BlockedTimeSlot, DatePriceOverride, WorkingHour } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { getApiErrorMessage } from "../../api/client";

const DAY_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const AUTOSAVE_DELAY_MS = 700;

type DaySaveState = "idle" | "pending" | "saving" | "saved" | "error";

export function SchedulePage() {
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedTimeSlot[]>([]);
  const [priceOverrides, setPriceOverrides] = useState<DatePriceOverride[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dayState, setDayState] = useState<Record<number, DaySaveState>>({});
  const timersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const [newBlockedDate, setNewBlockedDate] = useState({ date: "", reason: "" });
  const [newBlockedSlot, setNewBlockedSlot] = useState({ date: "", startTime: "", endTime: "", reason: "" });
  const [newPriceOverride, setNewPriceOverride] = useState({ date: "", price: "" });

  async function loadAll() {
    const [hoursRes, datesRes, slotsRes, pricesRes] = await Promise.all([
      ScheduleApi.getWorkingHours(),
      ScheduleApi.getBlockedDates(),
      ScheduleApi.getBlockedSlots(),
      ScheduleApi.getPriceOverrides(),
    ]);

    const byDay = new Map(hoursRes.data.map((h) => [h.dayOfWeek, h]));
    const complete: WorkingHour[] = Array.from({ length: 7 }, (_, dayOfWeek) =>
      byDay.get(dayOfWeek) ?? {
        dayOfWeek,
        isActive: false,
        startTime: "09:00",
        endTime: "18:00",
        breakStart: null,
        breakEnd: null,
        price: 0,
      }
    );

    setWorkingHours(complete);
    setBlockedDates(datesRes.data);
    setBlockedSlots(slotsRes.data);
    setPriceOverrides(pricesRes.data);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function updateLocalHour(dayOfWeek: number, patch: Partial<WorkingHour>) {
    setWorkingHours((prev) => prev.map((h) => (h.dayOfWeek === dayOfWeek ? { ...h, ...patch } : h)));
    setDayState((prev) => ({ ...prev, [dayOfWeek]: "pending" }));

    const merged = { ...workingHours.find((h) => h.dayOfWeek === dayOfWeek), ...patch } as WorkingHour;

    clearTimeout(timersRef.current[dayOfWeek]);
    timersRef.current[dayOfWeek] = setTimeout(() => {
      saveDay(merged);
    }, AUTOSAVE_DELAY_MS);
  }

  async function saveDay(hour: WorkingHour) {
    setDayState((prev) => ({ ...prev, [hour.dayOfWeek]: "saving" }));
    setError(null);
    try {
      await ScheduleApi.updateWorkingHour(hour);
      setDayState((prev) => ({ ...prev, [hour.dayOfWeek]: "saved" }));
      setTimeout(() => {
        setDayState((prev) => (prev[hour.dayOfWeek] === "saved" ? { ...prev, [hour.dayOfWeek]: "idle" } : prev));
      }, 1800);
    } catch (err) {
      setDayState((prev) => ({ ...prev, [hour.dayOfWeek]: "error" }));
      setError(getApiErrorMessage(err, "No se pudo guardar el horario."));
    }
  }

  async function addBlockedDate() {
    if (!newBlockedDate.date) return;
    try {
      await ScheduleApi.addBlockedDate(newBlockedDate.date, newBlockedDate.reason || undefined);
      setNewBlockedDate({ date: "", reason: "" });
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo bloquear la fecha."));
    }
  }

  async function addPriceOverride() {
    if (!newPriceOverride.date || !newPriceOverride.price) return;
    try {
      await ScheduleApi.setPriceOverride(newPriceOverride.date, Number(newPriceOverride.price));
      setNewPriceOverride({ date: "", price: "" });
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar el precio."));
    }
  }

  async function addBlockedSlot() {
    if (!newBlockedSlot.date || !newBlockedSlot.startTime || !newBlockedSlot.endTime) return;
    try {
      await ScheduleApi.addBlockedSlot(
        newBlockedSlot.date,
        newBlockedSlot.startTime,
        newBlockedSlot.endTime,
        newBlockedSlot.reason || undefined
      );
      setNewBlockedSlot({ date: "", startTime: "", endTime: "", reason: "" });
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo bloquear el horario."));
    }
  }

  return (
    <AdminLayout>
      <h2 className="mb-6 text-2xl font-semibold text-white">Gestión de horarios</h2>
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      <div className="mb-8 rounded-2xl border border-white/10 bg-charcoal p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-medium text-gold">Días y horario laboral</h3>
          <p className="text-xs text-gray-500">Los cambios se guardan automáticamente</p>
        </div>
        <div className="flex flex-col gap-2">
          {workingHours.map((h) => {
            const state = dayState[h.dayOfWeek] ?? "idle";
            return (
              <div
                key={h.dayOfWeek}
                className={`rounded-xl border p-4 transition-colors ${
                  h.isActive ? "border-gold/20 bg-gold/[0.03]" : "border-white/5 bg-black/10"
                }`}
              >
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex min-w-[6.5rem] items-center gap-2.5 select-none">
                    <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={h.isActive}
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { isActive: e.target.checked })}
                        className="peer sr-only"
                      />
                      <span className="absolute inset-0 rounded-full bg-white/10 transition-colors peer-checked:bg-gold" />
                      <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
                    </span>
                    <span className={h.isActive ? "font-medium text-white" : "text-gray-400"}>
                      {DAY_LABELS[h.dayOfWeek]}
                    </span>
                  </label>

                  <div className="flex flex-1 flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="time"
                        value={h.startTime}
                        disabled={!h.isActive}
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { startTime: e.target.value })}
                        className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-gold disabled:opacity-40"
                      />
                      <span className="text-xs text-gray-500">a</span>
                      <input
                        type="time"
                        value={h.endTime}
                        disabled={!h.isActive}
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { endTime: e.target.value })}
                        className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-gold disabled:opacity-40"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-gray-500">Descanso</span>
                      <input
                        type="time"
                        value={h.breakStart ?? ""}
                        disabled={!h.isActive}
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { breakStart: e.target.value || null })}
                        className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-gold disabled:opacity-40"
                      />
                      <span className="text-xs text-gray-500">–</span>
                      <input
                        type="time"
                        value={h.breakEnd ?? ""}
                        disabled={!h.isActive}
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { breakEnd: e.target.value || null })}
                        className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-gold disabled:opacity-40"
                      />
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 focus-within:border-gold">
                      <span className="text-sm text-gray-500">$</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={h.price}
                        disabled={!h.isActive}
                        placeholder="Precio"
                        onChange={(e) => updateLocalHour(h.dayOfWeek, { price: Number(e.target.value) })}
                        className="w-20 bg-transparent text-sm text-white outline-none disabled:opacity-40"
                      />
                    </div>
                  </div>

                  <div className="ml-auto flex w-20 shrink-0 justify-end text-xs">
                    {state === "pending" && <span className="text-gray-500">Editando…</span>}
                    {state === "saving" && <span className="text-gray-400">Guardando…</span>}
                    {state === "saved" && <span className="text-green-400">✓ Guardado</span>}
                    {state === "error" && <span className="text-red-400">Error</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-charcoal p-6">
          <h3 className="mb-4 text-lg font-medium text-gold">Días libres / vacaciones</h3>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              type="date"
              value={newBlockedDate.date}
              onChange={(e) => setNewBlockedDate((p) => ({ ...p, date: e.target.value }))}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <input
              placeholder="Motivo (opcional)"
              value={newBlockedDate.reason}
              onChange={(e) => setNewBlockedDate((p) => ({ ...p, reason: e.target.value }))}
              className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <button onClick={addBlockedDate} className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black">
              Agregar
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {blockedDates.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-white/5 px-3 py-2 text-sm"
              >
                <span className="text-white">
                  {b.date} {b.reason && <span className="text-gray-400">· {b.reason}</span>}
                </span>
                <button
                  onClick={async () => {
                    await ScheduleApi.removeBlockedDate(b.id);
                    await loadAll();
                  }}
                  className="text-red-400 hover:underline"
                >
                  Eliminar
                </button>
              </li>
            ))}
            {blockedDates.length === 0 && <p className="text-sm text-gray-400">Sin fechas bloqueadas.</p>}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-charcoal p-6">
          <h3 className="mb-4 text-lg font-medium text-gold">Bloquear horarios específicos</h3>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              type="date"
              value={newBlockedSlot.date}
              onChange={(e) => setNewBlockedSlot((p) => ({ ...p, date: e.target.value }))}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <input
              type="time"
              value={newBlockedSlot.startTime}
              onChange={(e) => setNewBlockedSlot((p) => ({ ...p, startTime: e.target.value }))}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <input
              type="time"
              value={newBlockedSlot.endTime}
              onChange={(e) => setNewBlockedSlot((p) => ({ ...p, endTime: e.target.value }))}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <input
              placeholder="Motivo (opcional)"
              value={newBlockedSlot.reason}
              onChange={(e) => setNewBlockedSlot((p) => ({ ...p, reason: e.target.value }))}
              className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
            />
            <button onClick={addBlockedSlot} className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black">
              Agregar
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {blockedSlots.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-white/5 px-3 py-2 text-sm"
              >
                <span className="text-white">
                  {b.date} {b.startTime}-{b.endTime}{" "}
                  {b.reason && <span className="text-gray-400">· {b.reason}</span>}
                </span>
                <button
                  onClick={async () => {
                    await ScheduleApi.removeBlockedSlot(b.id);
                    await loadAll();
                  }}
                  className="text-red-400 hover:underline"
                >
                  Eliminar
                </button>
              </li>
            ))}
            {blockedSlots.length === 0 && <p className="text-sm text-gray-400">Sin horarios bloqueados.</p>}
          </ul>
        </div>
      </div>

      <div className="mb-8 rounded-2xl border border-white/10 bg-charcoal p-6">
        <h3 className="mb-1 text-lg font-medium text-gold">Precios para fechas específicas</h3>
        <p className="mb-4 text-sm text-gray-400">
          Sube o baja el precio para un día puntual (feriado, fin de año, promoción) sin tocar el precio normal de
          ese día de la semana.
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <input
            type="date"
            value={newPriceOverride.date}
            onChange={(e) => setNewPriceOverride((p) => ({ ...p, date: e.target.value }))}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
          />
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="Precio"
            value={newPriceOverride.price}
            onChange={(e) => setNewPriceOverride((p) => ({ ...p, price: e.target.value }))}
            className="w-32 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-white"
          />
          <button onClick={addPriceOverride} className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black">
            Guardar precio
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {priceOverrides.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-white/5 px-3 py-2 text-sm"
            >
              <span className="text-white">
                {p.date} <span className="text-gold">· ${p.price}</span>
              </span>
              <button
                onClick={async () => {
                  await ScheduleApi.removePriceOverride(p.id);
                  await loadAll();
                }}
                className="text-red-400 hover:underline"
              >
                Eliminar
              </button>
            </li>
          ))}
          {priceOverrides.length === 0 && <p className="text-sm text-gray-400">Sin precios especiales.</p>}
        </ul>
      </div>
    </AdminLayout>
  );
}
