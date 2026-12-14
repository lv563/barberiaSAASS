import { useEffect, useState } from "react";
import { SuperAdminApi } from "../../api/endpoints";
import { BarberStatusLabel, type BarberSummary, type PlatformOverview } from "../../types";
import { useSuperAdminAuth } from "../../context/SuperAdminAuthContext";
import { getApiErrorMessage } from "../../api/client";

function statusBadgeClass(status: number) {
  if (status === 0) return "bg-gold/10 text-gold";
  if (status === 1) return "bg-green-500/10 text-green-400";
  return "bg-red-500/10 text-red-400";
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-charcoal p-4">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white">{value}</p>
    </div>
  );
}

const WEEKDAY_SHORT = ["D", "L", "M", "X", "J", "V", "S"];

function ActivityChart({ data }: { data: { date: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <div>
      <div className="flex h-16 items-end gap-[3px]">
        {data.map((d) => {
          const heightPct = d.count === 0 ? 4 : Math.max(10, Math.round((d.count / max) * 100));
          const label = `${d.date}: ${d.count} cita${d.count !== 1 ? "s" : ""}`;
          return (
            <div key={d.date} className="group relative flex-1" title={label}>
              <div
                className={`mx-auto w-full rounded-t ${d.count > 0 ? "bg-gold" : "bg-white/10"}`}
                style={{ height: `${heightPct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-[3px] border-t border-white/10 pt-1">
        {data.map((d) => {
          const dateObj = new Date(d.date + "T00:00:00");
          return (
            <span key={d.date} className="flex-1 text-center text-[9px] text-gray-500">
              {WEEKDAY_SHORT[dateObj.getDay()]}
            </span>
          );
        })}
      </div>
    </div>
  );
}

const TRIAL_PRESETS = [3, 7, 15, 30];

function addDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function generateRandomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function BarberCard({
  barber,
  busy,
  onAction,
  onUpdateSubscription,
  onResetPassword,
}: {
  barber: BarberSummary;
  busy: boolean;
  onAction: (action: "approve" | "disable" | "enable") => void;
  onUpdateSubscription: (isOnTrial: boolean, dueDate: string | null) => void;
  onResetPassword: (newPassword: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [isOnTrial, setIsOnTrial] = useState(barber.isOnTrial);
  const [dueDate, setDueDate] = useState(barber.subscriptionDueDate ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [lastSetPassword, setLastSetPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function copyCredentials() {
    if (!lastSetPassword) return;
    const text = `Usuario: ${barber.username}\nContraseña: ${lastSetPassword}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className={`rounded-xl border p-4 ${
        barber.status === 0 ? "border-gold/40 bg-gold/[0.04]" : "border-white/10 bg-charcoal"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium text-white">{barber.businessName}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${statusBadgeClass(barber.status)}`}>
              {BarberStatusLabel[barber.status]}
            </span>
            {barber.isOnTrial && (
              <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs text-blue-400">Trial</span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-400">
            @{barber.username} {barber.email && <span>· {barber.email}</span>} · /b/{barber.slug}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {barber.clientCount} clientes · {barber.appointmentCount} citas · ${barber.totalRevenue.toFixed(2)}{" "}
            facturados
            {barber.subscriptionDueDate && <span> · próximo pago {barber.subscriptionDueDate}</span>}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {barber.status !== 1 && (
            <button
              disabled={busy}
              onClick={() => onAction(barber.status === 0 ? "approve" : "enable")}
              className="rounded-lg border border-green-500/30 px-3 py-1.5 text-sm text-green-400 hover:bg-green-500/10 disabled:opacity-50"
            >
              {barber.status === 0 ? "Aprobar" : "Habilitar"}
            </button>
          )}
          {barber.status !== 2 && (
            <button
              disabled={busy}
              onClick={() => onAction("disable")}
              className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
            >
              Deshabilitar
            </button>
          )}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-gray-300 hover:text-white"
          >
            {expanded ? "Cerrar" : "Gestionar"}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 flex flex-col gap-4 border-t border-white/10 pt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-white/5 bg-black/20 p-3">
              <p className="mb-2 text-xs uppercase tracking-wide text-gray-500">Suscripción a la plataforma</p>
              <label className="mb-2 flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={isOnTrial}
                  onChange={(e) => setIsOnTrial(e.target.checked)}
                  className="h-4 w-4 accent-[#c9a24b]"
                />
                En período de prueba
              </label>

              <p className="mb-1 text-xs text-gray-500">Duración de la prueba</p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {TRIAL_PRESETS.map((days) => (
                  <button
                    key={days}
                    onClick={() => {
                      setIsOnTrial(true);
                      setDueDate(addDays(days));
                    }}
                    className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-gray-300 hover:border-gold/40 hover:text-gold"
                  >
                    {days} días
                  </button>
                ))}
              </div>

              <p className="mb-1 text-xs text-gray-500">Fecha de facturación / vencimiento</p>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-gold"
                />
                <button
                  onClick={() => onUpdateSubscription(isOnTrial, dueDate || null)}
                  className="rounded-lg bg-gold px-3 py-1.5 text-sm font-medium text-black hover:opacity-90"
                >
                  Guardar
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-white/5 bg-black/20 p-3">
              <p className="mb-2 text-xs uppercase tracking-wide text-gray-500">Usuario y contraseña</p>
              <p className="mb-2 text-sm text-white">
                Usuario: <span className="font-medium text-gold">{barber.username}</span>
              </p>
              <p className="mb-1 text-xs text-gray-500">
                La contraseña está encriptada y no se puede ver. Para dársela al barbero, genera una nueva.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Nueva contraseña"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-gold"
                />
                <button
                  onClick={() => setNewPassword(generateRandomPassword())}
                  className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-sm text-gray-300 hover:text-white"
                >
                  Generar
                </button>
                <button
                  onClick={() => {
                    onResetPassword(newPassword);
                    setLastSetPassword(newPassword);
                    setNewPassword("");
                  }}
                  disabled={newPassword.trim().length < 6}
                  className="shrink-0 rounded-lg bg-gold px-3 py-1.5 text-sm font-medium text-black disabled:opacity-40"
                >
                  Guardar
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">Mínimo 6 caracteres.</p>

              {lastSetPassword && (
                <div className="mt-3 rounded-lg border border-gold/30 bg-gold/[0.06] p-2.5">
                  <p className="text-xs text-gray-400">Comparte esto con el barbero:</p>
                  <p className="text-sm text-white">
                    Usuario: <span className="font-medium text-gold">{barber.username}</span>
                  </p>
                  <p className="text-sm text-white">
                    Contraseña: <span className="font-medium text-gold">{lastSetPassword}</span>
                  </p>
                  <button
                    onClick={copyCredentials}
                    className="mt-1.5 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-300 hover:text-white"
                  >
                    {copied ? "¡Copiado!" : "Copiar"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-white/5 bg-black/20 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-wide text-gray-500">Flujo de citas (últimos 14 días)</p>
              <p className="text-xs text-gray-400">
                <span className="text-gold">{barber.avgAppointmentsPerDay.toFixed(1)}</span>/día ·{" "}
                <span className="text-gold">{barber.avgAppointmentsPerWeek.toFixed(1)}</span>/semana ·{" "}
                <span className="text-gold">{barber.avgAppointmentsPerMonth.toFixed(1)}</span>/mes
              </p>
            </div>
            <ActivityChart data={barber.recentActivity} />
          </div>
        </div>
      )}
    </div>
  );
}

export function SuperAdminDashboardPage() {
  const { username, logout } = useSuperAdminAuth();
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [barbersRes, overviewRes] = await Promise.all([
        SuperAdminApi.getBarbers(),
        SuperAdminApi.getOverview(),
      ]);
      setBarbers(barbersRes.data);
      setOverview(overviewRes.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron cargar las barberías."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAction(id: string, action: "approve" | "disable" | "enable") {
    setBusyId(id);
    try {
      if (action === "approve") await SuperAdminApi.approve(id);
      if (action === "disable") await SuperAdminApi.disable(id);
      if (action === "enable") await SuperAdminApi.enable(id);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleUpdateSubscription(id: string, isOnTrial: boolean, dueDate: string | null) {
    setBusyId(id);
    try {
      await SuperAdminApi.updateSubscription(id, isOnTrial, dueDate);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetPassword(id: string, newPassword: string) {
    setBusyId(id);
    try {
      await SuperAdminApi.resetPassword(id, newPassword);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo resetear la contraseña."));
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = barbers.filter((b) => b.status === 0).length;

  return (
    <div className="min-h-screen bg-[#0d0d0d] p-4 text-white md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gold">Súper Admin</h1>
          <p className="text-sm text-gray-400">
            {barbers.length} barberías registradas
            {pendingCount > 0 && <span className="text-gold"> · {pendingCount} pendiente(s)</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">{username}</span>
          <button
            onClick={logout}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-gray-300 hover:border-gold/40 hover:text-gold"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {overview && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Barberías" value={overview.totalBarbers} />
          <StatCard label="En prueba" value={overview.barbersOnTrial} />
          <StatCard label="Citas totales" value={overview.totalAppointments} />
          <StatCard label="Facturado (completadas)" value={`$${overview.totalRevenue.toFixed(2)}`} />
        </div>
      )}

      {loading ? (
        <p className="text-gray-400">Cargando...</p>
      ) : barbers.length === 0 ? (
        <p className="text-gray-400">Todavía no hay barberías registradas.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {barbers.map((b) => (
            <BarberCard
              key={b.id}
              barber={b}
              busy={busyId === b.id}
              onAction={(action) => handleAction(b.id, action)}
              onUpdateSubscription={(isOnTrial, dueDate) => handleUpdateSubscription(b.id, isOnTrial, dueDate)}
              onResetPassword={(newPassword) => handleResetPassword(b.id, newPassword)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
