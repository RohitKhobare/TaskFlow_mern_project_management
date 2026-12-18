import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import useAuth from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { getErrorMessage } from '../services/api.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister(values) {
  const errors = {};
  const name = values.name.trim();

  if (name.length < 2) errors.name = 'Name must be at least 2 characters.';
  else if (name.length > 60) errors.name = 'Name cannot be longer than 60 characters.';

  const email = values.email.trim();
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';

  if (values.password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (values.password.length > 72) errors.password = 'Password cannot be longer than 72 characters.';
  else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = 'Password must include at least one letter and one number.';
  }

  if (!values.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setApiError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateRegister(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setApiError('');

    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`Welcome to TaskFlow, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'Could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-card">
        <div className="auth-card-head">
          <span className="auth-kicker">Create your workspace</span>
          <h2>Start with TaskFlow</h2>
          <p>Create a free account and bring your projects into focus.</p>
        </div>

        {apiError && (
          <div className="form-alert" role="alert">
            {apiError}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="register-name">Full name</label>
            <div className="input-icon-wrap">
              <UserRound size={17} aria-hidden="true" />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Rohit Khobare"
                value={values.name}
                onChange={handleChange('name')}
                maxLength={60}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'register-name-error' : undefined}
                autoFocus
              />
            </div>
            {errors.name && (
              <p className="field-error" id="register-name-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-email">Email address</label>
            <div className="input-icon-wrap">
              <Mail size={17} aria-hidden="true" />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={values.email}
                onChange={handleChange('email')}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'register-email-error' : undefined}
              />
            </div>
            {errors.email && (
              <p className="field-error" id="register-email-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-password">Password</label>
            <div className="input-icon-wrap has-trailing">
              <LockKeyhole size={17} aria-hidden="true" />
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={values.password}
                onChange={handleChange('password')}
                aria-invalid={Boolean(errors.password)}
                aria-describedby="register-password-hint"
              />
              <button
                type="button"
                className="input-trailing-btn"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                title={showPassword ? 'Hide passwords' : 'Show passwords'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {errors.password ? (
              <p className="field-error">{errors.password}</p>
            ) : (
              <p className="field-hint" id="register-password-hint">
                Use 8+ characters with at least one letter and one number.
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-confirm">Confirm password</label>
            <div className="input-icon-wrap">
              <LockKeyhole size={17} aria-hidden="true" />
              <input
                id="register-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={values.confirmPassword}
                onChange={handleChange('confirmPassword')}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
              />
            </div>
            {errors.confirmPassword && (
              <p className="field-error" id="register-confirm-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? (
              <>
                <LoadingSpinner size="sm" label="Creating your account" />
                Creating account…
              </>
            ) : (
              <>
                Create free account
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthShell>
  );
}
