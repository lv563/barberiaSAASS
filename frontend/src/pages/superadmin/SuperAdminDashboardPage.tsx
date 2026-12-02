import { useEffect, useState } from "react";
import { SuperAdminApi } from "../../api/endpoints";
import { BarberStatusLabel, type BarberSummary } from "../../types";
import { useSuperAdminAuth } from "../../context/SuperAdminAuthContext";
import { getApiErrorMessage } from "../../api/client";

function statusBadgeClass(status: number) {
  if (status === 0) return "bg-gold/10 text-gold";
  if (status === 1) return "bg-green-500/10 text-green-400";
  return "bg-red-500/10 text-red-400";
}

export function SuperAdminDashboardPage() {
  const { username, logout } = useSuperAdminAuth();
  const [barbers, setBarbers] = useState<BarberSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await SuperAdminApi.getBarbers();
      setBarbers(res.data);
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

      {loading ? (
        <p className="text-gray-400">Cargando...</p>
      ) : barbers.length === 0 ? (
        <p className="text-gray-400">Todavía no hay barberías registradas.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {barbers.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl border p-4 ${
                b.status === 0 ? "border-gold/40 bg-gold/[0.04]" : "border-white/10 bg-charcoal"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-white">{b.businessName}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs ${statusBadgeClass(b.status)}`}>
                      {BarberStatusLabel[b.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-400">
                    @{b.username} {b.email && <span>· {b.email}</span>} · /b/{b.slug}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {b.status !== 1 && (
                    <button
                      disabled={busyId === b.id}
                      onClick={() => handleAction(b.id, b.status === 0 ? "approve" : "enable")}
                      className="rounded-lg border border-green-500/30 px-3 py-1.5 text-sm text-green-400 hover:bg-green-500/10 disabled:opacity-50"
                    >
                      {b.status === 0 ? "Aprobar" : "Habilitar"}
                    </button>
                  )}
                  {b.status !== 2 && (
                    <button
                      disabled={busyId === b.id}
                      onClick={() => handleAction(b.id, "disable")}
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Deshabilitar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
