import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const links = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/appointments", label: "Citas" },
  { to: "/admin/clients", label: "Clientes" },
  { to: "/admin/schedule", label: "Horarios" },
  { to: "/admin/settings", label: "Configuración" },
];

export function Sidebar() {
  const { username, businessName, logout } = useAuth();

  return (
    <aside className="flex w-full flex-col border-b border-white/10 bg-charcoal md:h-screen md:w-60 md:justify-between md:border-b-0 md:border-r md:p-6">
      <div className="flex items-center justify-between gap-4 p-4 md:block md:p-0">
        <h1 className="truncate text-lg font-semibold tracking-wide text-gold md:mb-10 md:text-xl">
          {businessName ?? "Barbería"}
        </h1>
        <button
          onClick={logout}
          className="shrink-0 rounded-lg border border-white/10 px-3 py-1 text-xs text-gray-300 md:hidden"
        >
          Salir
        </button>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-white/10 px-2 pb-2 pt-1 md:flex-col md:gap-2 md:border-t-0 md:p-0">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-gold/10 text-gold"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="hidden border-t border-white/10 pt-4 md:block">
        <p className="mb-2 truncate text-sm text-gray-400">Sesión: {username}</p>
        <button
          onClick={logout}
          className="w-full rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-gold/40 hover:text-gold"
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
