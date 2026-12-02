import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { BarberAuthApi } from "../../api/endpoints";
import { getApiErrorMessage } from "../../api/client";

export function RegisterPage() {
  const [businessName, setBusinessName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await BarberAuthApi.register(businessName.trim(), username.trim(), password, email.trim() || undefined);
      setMessage(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudo completar el registro."));
    } finally {
      setLoading(false);
    }
  }

  if (message) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0d0d] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-charcoal p-8 text-center shadow-xl">
          <div className="mb-4 text-5xl">✓</div>
          <h1 className="mb-2 text-xl font-medium text-gold">¡Listo!</h1>
          <p className="mb-6 text-sm text-gray-400">{message}</p>
          <Link
            to="/admin/login"
            className="block w-full rounded-lg border border-white/10 py-2 text-sm text-gray-300 hover:text-white"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0d0d0d] px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-charcoal p-8 shadow-xl"
      >
        <h1 className="mb-1 text-center text-2xl font-semibold text-gold">Registra tu barbería</h1>
        <p className="mb-6 text-center text-sm text-gray-400">
          Tu cuenta quedará pendiente de aprobación antes de poder usarla.
        </p>

        <label className="mb-1 block text-sm text-gray-300">Nombre de tu barbería</label>
        <input
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="mb-4 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
          autoFocus
          required
        />

        <label className="mb-1 block text-sm text-gray-300">Usuario</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="mb-4 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
          required
          minLength={3}
        />

        <label className="mb-1 block text-sm text-gray-300">Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
          required
          minLength={6}
        />

        <label className="mb-1 block text-sm text-gray-300">Correo (opcional)</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-6 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-2 text-white outline-none focus:border-gold"
        />

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mb-3 w-full rounded-lg bg-gold py-2 font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Enviando..." : "Registrarme"}
        </button>
        <Link to="/admin/login" className="block text-center text-sm text-gray-400 hover:text-white">
          ¿Ya tienes cuenta? Inicia sesión
        </Link>
      </form>
    </div>
  );
}
