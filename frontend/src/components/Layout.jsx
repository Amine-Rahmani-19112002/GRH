import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  ShieldCheck,
  Palmtree,
  Clock,
  UserRound,
  ChevronDown,
  Settings,
  LogOut,
} from "lucide-react";
import { getUser, isAdmin, logout } from "../utils/auth";

const adminLinks = [
  { to: "/dashboard", label: "Tableau de bord", Icon: LayoutDashboard },
  { to: "/employees", label: "Collaborateurs", Icon: Users },
  { to: "/departments", label: "Départements", Icon: Building2 },
  { to: "/positions", label: "Postes", Icon: Briefcase },
  { to: "/users", label: "Comptes utilisateurs", Icon: ShieldCheck },
  { to: "/leaves", label: "Congés", Icon: Palmtree },
  { to: "/absences", label: "Absences & retards", Icon: Clock },
  { to: "/profile", label: "Mon profil", Icon: UserRound },
];

const employeeLinks = [
  { to: "/dashboard", label: "Mon espace", Icon: LayoutDashboard },
  { to: "/leaves", label: "Mes congés", Icon: Palmtree },
  { to: "/absences", label: "Mes absences", Icon: Clock },
  { to: "/profile", label: "Mon profil", Icon: UserRound },
];

function Layout({ children }) {
  const navigate = useNavigate();
  const user = getUser();
  const admin = isAdmin();
  const links = admin ? adminLinks : employeeLinks;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login");
  };

  const initials = (user?.name || "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo">D</span>
          <span>
            Designet <b>HR</b>
          </span>
        </div>

        <div className="menu-label">MENU</div>

        <nav>
          {links.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="user-menu" ref={menuRef} style={{ marginLeft: "auto" }}>
            <button
              type="button"
              className="user-trigger"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="avatar">{initials}</span>
              <span className="user-meta">
                <strong>{user?.name}</strong>
                <small>{admin ? "Administrateur RH" : "Employé"}</small>
              </span>
              <span className="chevron">
                <ChevronDown size={16} />
              </span>
            </button>

            {menuOpen && (
              <div className="user-dropdown" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/profile");
                  }}
                >
                  <Settings size={16} /> Paramètres
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="danger"
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Déconnexion
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}

export default Layout;