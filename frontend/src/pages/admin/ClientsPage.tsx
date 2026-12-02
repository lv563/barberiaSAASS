import { useEffect, useState } from "react";
import { CustomersApi } from "../../api/endpoints";
import type { Appointment, Client } from "../../types";
import { AppointmentStatusLabel } from "../../types";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { getApiErrorMessage } from "../../api/client";
import { formatTime12h } from "../../utils/time";

function ClientRow({ client, onUpdated }: { client: Client; onUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [loadingAppointments, setLoadingAppointments] = useState(false);

  const [name, setName] = useState(client.name);
  const [isTrial, setIsTrial] = useState(client.isTrial);
  const [lastPaymentDate, setLastPaymentDate] = useState(client.lastPaymentDate ?? "");
  const [notes, setNotes] = useState(client.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && appointments === null) {
      setLoadingAppointments(true);
      try {
        const res = await CustomersApi.getAppointments(client.phone);
        setAppointments(res.data);
      } finally {
        setLoadingAppointments(false);
      }
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await CustomersApi.upsert(client.phone, name, isTrial, lastPaymentDate || null, notes || null);
      setSaved(true);
      onUpdated();
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border transition-colors ${
        isTrial ? "border-gold/30 bg-gold/[0.03]" : "border-white/10 bg-charcoal"
      }`}
    >
      <button onClick={toggleOpen} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left hover:bg-white/5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="truncate font-medium text-white">{client.name}</span>
          <span className="shrink-0 text-sm text-gray-400">{client.phone}</span>
          {isTrial && (
            <span className="shrink-0 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold">
              En prueba
            </span>
          )}
          <span className="shrink-0 text-xs text-gray-500">
            {client.appointmentCount} cita{client.appointmentCount !== 1 ? "s" : ""}
          </span>
          {client.lastPaymentDate && (
            <span className="shrink-0 text-xs text-gray-500">· Pagó el {client.lastPaymentDate}</span>
          )}
        </div>
        <span className={`shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>

      {open && (
        <div className="border-t border-white/10 bg-black/20 p-4">
          {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs text-gray-500">Nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-500">Fecha de pago</label>
              <input
                type="date"
                value={lastPaymentDate}
                onChange={(e) => setLastPaymentDate(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-gold"
              />
            </div>
            <label className="mb-1 flex items-center gap-2 pb-1.5 text-sm text-white">
              <input
                type="checkbox"
                checked={isTrial}
                onChange={(e) => setIsTrial(e.target.checked)}
                className="h-4 w-4 accent-[#c9a24b]"
              />
              Período de prueba
            </label>
            <div className="min-w-[14rem] flex-1">
              <label className="mb-1 block text-xs text-gray-500">Notas</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas (opcional)"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-sm text-white outline-none focus:border-gold"
              />
            </div>
            <button
              onClick={save}
              disabled={saving}
              className="rounded-lg bg-gold px-4 py-1.5 text-sm font-medium text-black hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Guardando..." : saved ? "✓ Guardado" : "Guardar"}
            </button>
          </div>

          <p className="mb-2 text-xs uppercase tracking-wide text-gray-500">Historial de citas</p>
          {loadingAppointments ? (
            <p className="text-sm text-gray-400">Cargando...</p>
          ) : appointments && appointments.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {appointments.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-white/5 px-3 py-2 text-sm">
                  <span className="text-gray-300">{a.date}</span>
                  <span className="text-gray-400">{formatTime12h(a.startTime)}</span>
                  <span className="text-gold">${a.price}</span>
                  <span className="text-xs text-gray-500">{AppointmentStatusLabel[a.status]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">Sin citas registradas.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await CustomersApi.getAll();
      setClients(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron cargar los clientes."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.toLowerCase().includes(search.toLowerCase())
  );

  const trialCount = clients.filter((c) => c.isTrial).length;

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-white">Clientes</h2>
        <span className="text-sm text-gray-400">
          {clients.length} cliente{clients.length !== 1 ? "s" : ""}
          {trialCount > 0 && <span className="text-gold"> · {trialCount} en prueba</span>}
        </span>
      </div>

      <input
        placeholder="Buscar por nombre o teléfono"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-6 w-full max-w-sm rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
      />

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="text-gray-400">Cargando...</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-400">
          {clients.length === 0 ? "Todavía no tienes clientes registrados." : "Sin resultados."}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((c) => (
            <ClientRow key={c.phone} client={c} onUpdated={load} />
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
