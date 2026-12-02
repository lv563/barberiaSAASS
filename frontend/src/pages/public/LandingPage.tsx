import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d0d0d] px-4 text-center text-white">
      <h1 className="mb-2 text-4xl font-semibold text-gold">Barbería</h1>
      <p className="mb-8 max-w-md text-gray-400">
        El sistema de reservas para tu barbería. Tus clientes agendan solos, tú administras todo desde tu panel.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          to="/registro"
          className="rounded-lg bg-gold px-6 py-3 font-medium text-black hover:opacity-90"
        >
          Registra tu barbería
        </Link>
        <Link
          to="/admin/login"
          className="rounded-lg border border-white/10 px-6 py-3 text-gray-300 hover:text-white"
        >
          Ya tengo cuenta
        </Link>
      </div>
      <p className="mt-10 text-xs text-gray-600">
        ¿Buscas la página de reservas de tu barbero? Pídele su enlace directo.
      </p>
    </div>
  );
}
