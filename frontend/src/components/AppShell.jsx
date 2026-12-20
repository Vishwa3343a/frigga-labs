import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  AlertTriangle,
  BookOpen,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AppShell() {
  const { user, logout } = useAuth();
  const initials = (user?.name || 'SR')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={18} />
          </div>
          <div>
            <div className="brand-name">CloudPulse</div>
            <div className="brand-sub">Incident &amp; Runbook Ops</div>
          </div>
        </div>

        <nav className="nav-group" aria-label="Primary">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/incidents"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <AlertTriangle size={17} />
            <span>Incidents</span>
          </NavLink>
          <NavLink
            to="/runbooks"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <BookOpen size={17} />
            <span>Runbooks</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user?.name}</div>
              <div className="user-team">{user?.team || user?.email}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

