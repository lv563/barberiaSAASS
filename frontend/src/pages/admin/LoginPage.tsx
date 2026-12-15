import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { BarberAuthApi } from "../../api/endpoints";
import { getApiErrorMessage } from "../../api/client";

interface AvailableUser {
  username: string;
  businessName: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<AvailableUser[]>([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    BarberAuthApi.availableUsers()
      .then((res) => setUsers(res.data))
      .catch(() => setError("No se pudo cargar la lista de usuarios."))
      .finally(() => setLoadingUsers(false));
  }, []);

  async function handleSubmit() {
    if (!selected) return;
    setError(null);
    setLoading(true);
    try {
      await login(selected);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo iniciar sesión."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0d0d0d] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-charcoal p-8 shadow-xl">
        <h1 className="mb-1 text-center text-2xl font-semibold text-gold">Barbería</h1>
        <p className="mb-6 text-center text-sm text-gray-400">Panel administrativo</p>

        <label className="mb-1 block text-sm text-gray-300">Selecciona tu usuario</label>
        {loadingUsers ? (
          <p className="mb-4 text-sm text-gray-500">Cargando usuarios...</p>
        ) : (
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="mb-6 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
          >
            <option value="">-- Elige tu barbería --</option>
            {users.map((u) => (
              <option key={u.username} value={u.username}>
                {u.businessName} ({u.username})
              </option>
            ))}
          </select>
        )}

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || !selected}
          className="w-full rounded-lg bg-gold py-2 font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Ingresando..." : "Ingresar"}
        </button>
        <Link to="/registro" className="mt-4 block text-center text-sm text-gray-400 hover:text-white">
          ¿Eres nuevo? Registra tu barbería
        </Link>
      </div>
    </div>
  );
}
