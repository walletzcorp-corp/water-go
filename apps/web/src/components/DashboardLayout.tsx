import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

export interface NavItem {
  to: string;
  label: string;
}

export function DashboardLayout({ brand, navItems }: { brand: string; navItems: NavItem[] }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">{brand}</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to.endsWith("") && !item.to.includes("/", 1)}
            className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
          >
            {item.label}
          </NavLink>
        ))}
        <div className="sidebar-footer">
          <div style={{ fontWeight: 600, color: "var(--color-text)" }}>{user?.nome}</div>
          <div>{user?.email}</div>
          <button className="btn btn-secondary btn-sm mt-2" onClick={() => logout()}>
            Sair
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
