import { useEffect, useState } from "react";
import { AppointmentsApi } from "../../api/endpoints";
import type { AppointmentStats } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { formatTime12h } from "../../utils/time";
import { useAuth } from "../../context/AuthContext";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-charcoal p-6">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
    </div>
  );
}

export function DashboardPage() {
  const { slug } = useAuth();
  const [stats, setStats] = useState<AppointmentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const publicUrl = slug ? `${window.location.origin}/b/${slug}` : "";

  useEffect(() => {
    AppointmentsApi.getStats()
      .then((res) => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  function copyLink() {
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <AdminLayout>
      <h2 className="mb-6 text-2xl font-semibold text-white">Dashboard</h2>

      {slug && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/20 bg-gold/[0.04] p-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-gold">Tu enlace de reservas</p>
            <p className="truncate text-sm text-gray-300">{publicUrl}</p>
          </div>
          <button
            onClick={copyLink}
            className="shrink-0 rounded-lg bg-gold px-4 py-2 text-sm font-medium text-black hover:opacity-90"
          >
            {copied ? "¡Copiado!" : "Copiar enlace"}
          </button>
        </div>
      )}

      {loading && <p className="text-gray-400">Cargando...</p>}

      {stats && (
        <>
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total de citas" value={stats.total} />
            <StatCard label="Pendientes" value={stats.pending} />
            <StatCard label="Completadas" value={stats.completed} />
            <StatCard label="Canceladas" value={stats.cancelled} />
          </div>

          <div className="rounded-2xl border border-white/10 bg-charcoal p-6">
            <h3 className="mb-4 text-lg font-medium text-gold">Citas de hoy</h3>
            {stats.todayAppointments.length === 0 ? (
              <p className="text-sm text-gray-400">No hay citas programadas para hoy.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {stats.todayAppointments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-3">
                    <span className="text-white">{a.customerName}</span>
                    <span className="text-sm text-gray-400">{formatTime12h(a.startTime)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
