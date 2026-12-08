import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AppointmentsApi, AvailabilityApi, PublicBarberApi } from "../../api/endpoints";
import type { AvailableSlot, MonthAvailability } from "../../types";
import { getApiErrorMessage } from "../../api/client";
import { formatTime12h, todayDateOnly } from "../../utils/time";

type Step = "name" | "date" | "time" | "confirm" | "done";

const WEEKDAY_LABELS = ["D", "L", "M", "M", "J", "V", "S"];
const MONTH_LABELS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export function BookingPage() {
  const { slug = "" } = useParams<{ slug: string }>();

  const [businessName, setBusinessName] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [step, setStep] = useState<Step>("name");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1-12

  const [monthAvailability, setMonthAvailability] = useState<MonthAvailability[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [dayPrice, setDayPrice] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    PublicBarberApi.get(slug)
      .then((res) => setBusinessName(res.data.businessName))
      .catch(() => setNotFound(true));
  }, [slug]);

  useEffect(() => {
    if (step !== "date" || notFound) return;
    setLoading(true);
    AvailabilityApi.getMonth(slug, viewYear, viewMonth)
      .then((res) => setMonthAvailability(res.data))
      .catch((err) => setError(getApiErrorMessage(err, "No se pudo cargar el calendario.")))
      .finally(() => setLoading(false));
  }, [step, viewYear, viewMonth, slug, notFound]);

  const firstDayOffset = useMemo(() => new Date(viewYear, viewMonth - 1, 1).getDay(), [viewYear, viewMonth]);

  function goToPreviousMonth() {
    const prev = new Date(viewYear, viewMonth - 2, 1);
    setViewYear(prev.getFullYear());
    setViewMonth(prev.getMonth() + 1);
  }

  function goToNextMonth() {
    const next = new Date(viewYear, viewMonth, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth() + 1);
  }

  async function selectDate(date: string) {
    setSelectedDate(date);
    setError(null);
    setLoading(true);
    try {
      const res = await AvailabilityApi.getDay(slug, date);
      setSlots(res.data.slots);
      setDayPrice(res.data.price);
      setStep("time");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo cargar la disponibilidad."));
    } finally {
      setLoading(false);
    }
  }

  async function confirmBooking() {
    if (!selectedDate || !selectedSlot) return;
    setLoading(true);
    setError(null);
    try {
      await AppointmentsApi.create(slug, customerName.trim(), customerPhone.trim(), selectedDate, selectedSlot.startTime);
      setStep("done");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo completar la reserva. Intenta con otro horario."));
    } finally {
      setLoading(false);
    }
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d0d0d] px-4 text-center text-white">
        <h1 className="mb-2 text-2xl font-semibold text-gold">Enlace no válido</h1>
        <p className="text-sm text-gray-400">Esta barbería no existe o todavía no está activa.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-[#0d0d0d] px-4 py-10 text-white">
      <h1 className="mb-1 text-3xl font-semibold text-gold">{businessName ?? "..."}</h1>
      <p className="mb-8 text-sm text-gray-400">Reserva tu cita en segundos</p>

      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-charcoal p-6 shadow-xl">
        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {step === "name" && (
          <div>
            <h2 className="mb-4 text-lg font-medium text-white">¿Cuál es tu nombre?</h2>
            <input
              autoFocus
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Tu nombre"
              className="mb-4 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-gold"
            />
            <label className="mb-1 block text-sm text-gray-400">Tu teléfono</label>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Ej: 809-555-1234"
              type="tel"
              className="mb-4 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-gold"
            />
            <button
              disabled={!customerName.trim() || !customerPhone.trim()}
              onClick={() => setStep("date")}
              className="w-full rounded-lg bg-gold py-3 font-medium text-black disabled:opacity-40"
            >
              Continuar
            </button>
          </div>
        )}

        {step === "date" && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <button onClick={goToPreviousMonth} className="rounded-lg px-2 py-1 text-gray-400 hover:text-gold">
                ◀
              </button>
              <h2 className="text-lg font-medium text-white">
                {MONTH_LABELS[viewMonth - 1]} {viewYear}
              </h2>
              <button onClick={goToNextMonth} className="rounded-lg px-2 py-1 text-gray-400 hover:text-gold">
                ▶
              </button>
            </div>

            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
              {WEEKDAY_LABELS.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>

            {loading ? (
              <p className="py-8 text-center text-gray-400">Cargando...</p>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOffset }).map((_, i) => <span key={`blank-${i}`} />)}
                {monthAvailability.map((d) => {
                  const dayNumber = Number(d.date.split("-")[2]);
                  const isPast = d.date < todayDateOnly();
                  const disabled = !d.isAvailable || isPast;
                  return (
                    <button
                      key={d.date}
                      disabled={disabled}
                      onClick={() => selectDate(d.date)}
                      className={`flex aspect-square flex-col items-center justify-center rounded-lg text-sm ${
                        disabled
                          ? "cursor-not-allowed text-gray-600"
                          : "bg-gold/10 text-gold hover:bg-gold/20"
                      }`}
                    >
                      <span>{dayNumber}</span>
                      {d.isAvailable && d.price > 0 && (
                        <span className="text-[9px] leading-none text-gold/70">${d.price}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-3 text-center text-xs text-gray-500">
              Solo puedes reservar dentro de la semana activa. El próximo domingo se habilita la semana siguiente.
            </p>

            <button
              onClick={() => setStep("name")}
              className="mt-4 w-full rounded-lg border border-white/10 py-2 text-sm text-gray-300 hover:text-white"
            >
              Volver
            </button>
          </div>
        )}

        {step === "time" && selectedDate && (
          <div>
            <h2 className="mb-1 text-lg font-medium text-white">Horarios disponibles — {selectedDate}</h2>
            {dayPrice > 0 && <p className="mb-4 text-sm text-gold">Precio: ${dayPrice}</p>}
            {slots.length === 0 ? (
              <p className="mb-4 text-sm text-gray-400">No hay horarios disponibles para este día.</p>
            ) : (
              <div className="mb-4 grid grid-cols-3 gap-2">
                {slots.map((s) => (
                  <button
                    key={s.startTime}
                    onClick={() => {
                      setSelectedSlot(s);
                      setStep("confirm");
                    }}
                    className="rounded-lg border border-white/10 py-2 text-sm text-white hover:border-gold hover:text-gold"
                  >
                    {formatTime12h(s.startTime)}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setStep("date")}
              className="w-full rounded-lg border border-white/10 py-2 text-sm text-gray-300 hover:text-white"
            >
              Elegir otra fecha
            </button>
          </div>
        )}

        {step === "confirm" && selectedDate && selectedSlot && (
          <div>
            <h2 className="mb-4 text-lg font-medium text-white">Confirmar reserva</h2>
            <div className="mb-6 rounded-lg border border-white/10 p-4 text-sm">
              <p className="mb-1 text-gray-400">
                Nombre: <span className="text-white">{customerName}</span>
              </p>
              <p className="mb-1 text-gray-400">
                Teléfono: <span className="text-white">{customerPhone}</span>
              </p>
              <p className="mb-1 text-gray-400">
                Fecha: <span className="text-white">{selectedDate}</span>
              </p>
              <p className={dayPrice > 0 ? "mb-1 text-gray-400" : "text-gray-400"}>
                Hora: <span className="text-white">{formatTime12h(selectedSlot.startTime)}</span>
              </p>
              {dayPrice > 0 && (
                <p className="text-gray-400">
                  Precio: <span className="text-gold">${dayPrice}</span>
                </p>
              )}
            </div>
            <button
              onClick={confirmBooking}
              disabled={loading}
              className="mb-2 w-full rounded-lg bg-gold py-3 font-medium text-black disabled:opacity-50"
            >
              {loading ? "Confirmando..." : "Confirmar cita"}
            </button>
            <button
              onClick={() => setStep("time")}
              className="w-full rounded-lg border border-white/10 py-2 text-sm text-gray-300 hover:text-white"
            >
              Volver
            </button>
          </div>
        )}

        {step === "done" && (
          <div className="text-center">
            <div className="mb-4 text-5xl">✓</div>
            <h2 className="mb-2 text-xl font-medium text-gold">¡Cita agendada!</h2>
            <p className="mb-6 text-sm text-gray-400">
              Tu cita quedó registrada para el {selectedDate} a las{" "}
              {selectedSlot ? formatTime12h(selectedSlot.startTime) : ""}.
            </p>
            <button
              onClick={() => {
                setStep("name");
                setCustomerName("");
                setCustomerPhone("");
                setSelectedDate(null);
                setSelectedSlot(null);
              }}
              className="w-full rounded-lg border border-white/10 py-2 text-sm text-gray-300 hover:text-white"
            >
              Reservar otra cita
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
