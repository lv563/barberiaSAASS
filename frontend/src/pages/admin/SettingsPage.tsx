import { useEffect, useState } from "react";
import { ScheduleApi } from "../../api/endpoints";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { getApiErrorMessage } from "../../api/client";

const DURATIONS = [30, 45, 60];

export function SettingsPage() {
  const [duration, setDuration] = useState(30);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ScheduleApi.getSettings().then((res) => setDuration(res.data.slotDurationMinutes));
  }, []);

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await ScheduleApi.updateSettings(duration);
      setMessage("Configuración guardada.");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo guardar la configuración."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout>
      <h2 className="mb-6 text-2xl font-semibold text-white">Configuración</h2>

      <div className="max-w-md rounded-2xl border border-white/10 bg-charcoal p-6">
        <h3 className="mb-4 text-lg font-medium text-gold">Duración de cada cita</h3>
        <div className="mb-4 flex gap-3">
          {DURATIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDuration(d)}
              className={`flex-1 rounded-lg border px-4 py-2 text-sm ${
                duration === d
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-white/10 text-gray-300 hover:border-white/30"
              }`}
            >
              {d} min
            </button>
          ))}
        </div>

        {message && <p className="mb-3 text-sm text-green-400">{message}</p>}
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

        <button
          onClick={save}
          disabled={saving}
          className="w-full rounded-lg bg-gold py-2 font-medium text-black hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </AdminLayout>
  );
}
