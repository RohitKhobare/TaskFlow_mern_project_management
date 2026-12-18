import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import useAuth from '../hooks/useAuth.js';

export default function NotFound() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <Logo />
        <span className="not-found-code" aria-hidden="true">
          404
        </span>
        <span className="not-found-icon" aria-hidden="true">
          <Compass size={24} />
        </span>
        <h1>This page took a detour.</h1>
        <p>
          The page you are looking for does not exist, was moved, or the link may be incorrect.
        </p>
        <Link to={isAuthenticated ? '/dashboard' : '/login'} className="btn btn-primary">
          <ArrowLeft size={16} />
          {isAuthenticated ? 'Back to dashboard' : 'Back to login'}
        </Link>
      </div>
    </div>
  );
}
