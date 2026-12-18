import { Link, useLocation } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import useAuth from '../hooks/useAuth.js';
import { getInitials } from '../utils/formatDate.js';

function getPageMeta(pathname) {
  if (pathname === '/dashboard') {
    return { title: 'Dashboard', subtitle: 'A clear view of your projects, tasks and deadlines.' };
  }
  if (pathname === '/projects') {
    return { title: 'Projects', subtitle: 'Plan, organise and track every project in one place.' };
  }
  if (pathname.startsWith('/projects/')) {
    return { title: 'Project details', subtitle: 'Follow progress and manage the tasks in this project.' };
  }
  if (pathname === '/tasks') {
    return { title: 'Tasks', subtitle: 'Find, prioritise and finish the next most important thing.' };
  }
  if (pathname === '/profile') {
    return { title: 'Profile', subtitle: 'Manage your personal details and account security.' };
  }
  return { title: 'TaskFlow', subtitle: 'Smart project and task management.' };
}

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const meta = getPageMeta(pathname);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Open navigation">
          <Menu size={21} />
        </button>
        <div className="topbar-title">
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <Link to="/tasks?new=1" className="btn btn-primary btn-sm topbar-new-task">
          <Plus size={16} />
          <span>New task</span>
        </Link>
        <Link to="/profile" className="topbar-avatar" aria-label="Open profile">
          {getInitials(user?.name)}
        </Link>
      </div>
    </header>
  );
}
