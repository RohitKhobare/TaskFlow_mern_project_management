import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  UserRound,
  X,
} from 'lucide-react';
import Logo from './Logo.jsx';
import useAuth from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { getInitials } from '../utils/formatDate.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.info('You have been logged out.');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Could not log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`sidebar-overlay ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-label="Close navigation"
        tabIndex={open ? 0 : -1}
      />

      <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-head">
          <Link to="/dashboard" onClick={onClose} aria-label="TaskFlow dashboard">
            <Logo />
          </Link>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-label">Workspace</p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-card">
          <div className="sidebar-card-icon" aria-hidden="true">
            <CheckBadge />
          </div>
          <strong>Small steps, every day.</strong>
          <p>Break work into clear tasks and watch your progress add up.</p>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="avatar">{getInitials(user?.name)}</span>
            <div className="sidebar-user-copy">
              <strong>{user?.name || 'TaskFlow user'}</strong>
              <span>{user?.email || ''}</span>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-block" onClick={handleLogout} disabled={loggingOut}>
            <LogOut size={16} />
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </aside>
    </>
  );
}

function CheckBadge() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M8.2 12.3l2.5 2.5 5.1-5.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
