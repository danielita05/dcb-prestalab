import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Building2, ClipboardList, FlaskConical, LayoutDashboard, LogOut, Package, PackageSearch, UserRound, Users } from "lucide-react";
import { useAuth } from "../auth";
import { ROLES } from "../labels";
import Badge from "./Badge";
import InstallButton from "./InstallButton";
import { useOnline } from "../hooks/usePwa";

const LINKS = [
  { to: "/inicio", label: "Inicio", icon: LayoutDashboard, roles: ["ADMIN", "ENCARGADO"] },
  { to: "/catalogo", label: "Catálogo", icon: PackageSearch, roles: ["ADMIN", "ENCARGADO", "ALUMNO"] },
  { to: "/mis-prestamos", label: "Mis préstamos", icon: ClipboardList, roles: ["ALUMNO"] },
  { to: "/solicitudes", label: "Solicitudes", icon: ClipboardList, roles: ["ADMIN", "ENCARGADO"] },
  { to: "/equipos", label: "Equipos", icon: Package, roles: ["ADMIN"] },
  { to: "/laboratorios", label: "Laboratorios", short: "Labs", icon: Building2, roles: ["ADMIN"] },
  { to: "/usuarios", label: "Usuarios", icon: Users, roles: ["ADMIN"] },
  { to: "/perfil", label: "Mi perfil", short: "Perfil", icon: UserRound, roles: ["ADMIN", "ENCARGADO", "ALUMNO"], desktopOnly: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = LINKS.filter((l) => l.roles.includes(user.role));
  const role = ROLES[user.role];
  const online = useOnline();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">
            <FlaskConical size={22} />
          </div>
          <span>PrestaLab</span>
        </div>
        <nav className="nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="nav-link">
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-extra">
          <InstallButton className="btn btn-ghost btn-sm btn-block" />
          <span className={"net-dot " + (online ? "on" : "off")}>{online ? "En línea" : "Sin conexión"}</span>
        </div>
        <div className="user-card">
          <Link to="/perfil" className="avatar" title="Mi perfil" aria-label="Mi perfil">{user.name.charAt(0).toUpperCase()}</Link>
          <div className="user-info">
            <strong>{user.name}</strong>
            <Badge tone={role.tone}>{role.label}</Badge>
          </div>
          <button className="icon-btn" onClick={handleLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">
            <FlaskConical size={20} />
          </div>
          <span>PrestaLab</span>
        </div>
        <div className="topbar-right">
          <InstallButton className="icon-btn" compact />
          {!online && <span className="net-dot off" aria-label="Sin conexión" />}
          <Badge tone={role.tone}>{role.label}</Badge>
          <Link to="/perfil" className="avatar avatar-sm" aria-label="Mi perfil">{user.name.charAt(0).toUpperCase()}</Link>
          <button className="icon-btn" onClick={handleLogout} aria-label="Cerrar sesión">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <nav className="bottom-nav">
        {links.filter((l) => !l.desktopOnly).map(({ to, label, short, icon: Icon }) => (
          <NavLink key={to} to={to} className="bottom-link">
            <Icon size={20} />
            <span>{short || label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
