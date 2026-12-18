import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Fingerprint, KeyRound, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import useAuth from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import authService from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import { formatDate, getInitials } from '../utils/formatDate.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

function validateProfile(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();

  if (name.length < 2) errors.name = 'Name must be at least 2 characters.';
  else if (name.length > 60) errors.name = 'Name cannot be longer than 60 characters.';
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';

  return errors;
}

function validatePasswords(values) {
  const errors = {};

  if (!values.currentPassword) errors.currentPassword = 'Enter your current password.';

  if (values.newPassword.length < 8) errors.newPassword = 'New password must be at least 8 characters.';
  else if (values.newPassword.length > 72) {
    errors.newPassword = 'New password cannot be longer than 72 characters.';
  } else if (!/[A-Za-z]/.test(values.newPassword) || !/\d/.test(values.newPassword)) {
    errors.newPassword = 'Use at least one letter and one number.';
  } else if (values.newPassword === values.currentPassword) {
    errors.newPassword = 'New password must be different from the current password.';
  }

  if (!values.confirmPassword) errors.confirmPassword = 'Confirm your new password.';
  else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setProfile({ name: user?.name || '', email: user?.email || '' });
  }, [user?.name, user?.email]);

  const handleProfileChange = (field) => (event) => {
    const { value } = event.target;
    setProfile((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
    setProfileError('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateProfile(profile);
    setProfileErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingProfile(true);
    setProfileError('');

    try {
      const name = profile.name.trim();
      const email = profile.email.trim();

      if (name === user.name && email === user.email) {
        toast.info('Your profile is already up to date.');
        return;
      }

      // The API accepts a name-only, email-only or combined update.
      await updateProfile(email === user.email ? { name } : { name, email });
      toast.success('Profile updated successfully.');
    } catch (error) {
      setProfileError(getErrorMessage(error, 'Could not update your profile. Please try again.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = (field) => (event) => {
    const { value } = event.target;
    setPasswords((current) => ({ ...current, [field]: value }));
    setPasswordErrors((current) => ({ ...current, [field]: undefined }));
    setPasswordError('');
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validatePasswords(passwords);
    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setChangingPassword(true);
    setPasswordError('');

    try {
      await authService.changePassword(passwords);
      setPasswords(EMPTY_PASSWORDS);
      toast.success('Password changed successfully.');
    } catch (error) {
      setPasswordError(getErrorMessage(error, 'Could not change your password. Please try again.'));
    } finally {
      setChangingPassword(false);
    }
  };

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
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Account</p>
          <h2>Your profile</h2>
          <p className="page-subtitle">
            Keep your personal details current and protect access to your workspace.
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <aside className="card profile-card">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(user?.name)}
          </div>
          <h3>{user?.name}</h3>
          <p className="profile-email">{user?.email}</p>
          <span className="badge badge-completed">
            <ShieldCheck size={13} />
            Workspace owner
          </span>

          <dl className="profile-details">
            <div>
              <dt>
                <CalendarDays size={15} />
                Member since
              </dt>
              <dd>
                {formatDate(user?.createdAt, {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </dd>
            </div>
            <div>
              <dt>
                <Fingerprint size={15} />
                Account ID
              </dt>
              <dd className="mono-id">{user?._id}</dd>
            </div>
          </dl>

          <button type="button" className="btn btn-secondary btn-block" onClick={handleLogout} disabled={loggingOut}>
            <LogOut size={16} />
            {loggingOut ? 'Logging out…' : 'Log out of this device'}
          </button>
        </aside>

        <div className="profile-forms">
          <section className="card form-card" aria-labelledby="personal-info-title">
            <div className="form-card-head">
              <span className="form-card-icon" aria-hidden="true">
                <UserRound size={19} />
              </span>
              <div>
                <h3 id="personal-info-title">Personal information</h3>
                <p>Update the name and email address linked to your account.</p>
              </div>
            </div>

            {profileError && (
              <div className="form-alert" role="alert">
                {profileError}
              </div>
            )}

            <form className="form-stack" onSubmit={handleProfileSubmit} noValidate>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="profile-name">Full name</label>
                  <div className="input-icon-wrap">
                    <UserRound size={17} aria-hidden="true" />
                    <input
                      id="profile-name"
                      type="text"
                      autoComplete="name"
                      value={profile.name}
                      onChange={handleProfileChange('name')}
                      maxLength={60}
                      aria-invalid={Boolean(profileErrors.name)}
                    />
                  </div>
                  {profileErrors.name && <p className="field-error">{profileErrors.name}</p>}
                </div>

                <div className="field">
                  <label htmlFor="profile-email">Email address</label>
                  <div className="input-icon-wrap">
                    <Mail size={17} aria-hidden="true" />
                    <input
                      id="profile-email"
                      type="email"
                      autoComplete="email"
                      value={profile.email}
                      onChange={handleProfileChange('email')}
                      aria-invalid={Boolean(profileErrors.email)}
                    />
                  </div>
                  {profileErrors.email && <p className="field-error">{profileErrors.email}</p>}
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingProfile || (profile.name.trim() === user?.name && profile.email.trim() === user?.email)}
                >
                  {savingProfile && <LoadingSpinner size="sm" label="Saving profile" />}
                  Save changes
                </button>
              </div>
            </form>
          </section>

          <section className="card form-card" aria-labelledby="password-title">
            <div className="form-card-head">
              <span className="form-card-icon form-card-icon-purple" aria-hidden="true">
                <KeyRound size={19} />
              </span>
              <div>
                <h3 id="password-title">Change password</h3>
                <p>Use a strong password you do not use on any other website.</p>
              </div>
            </div>

            {passwordError && (
              <div className="form-alert" role="alert">
                {passwordError}
              </div>
            )}

            <form className="form-stack" onSubmit={handlePasswordSubmit} noValidate>
              <div className="field">
                <label htmlFor="current-password">Current password</label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={passwords.currentPassword}
                  onChange={handlePasswordChange('currentPassword')}
                  aria-invalid={Boolean(passwordErrors.currentPassword)}
                />
                {passwordErrors.currentPassword && (
                  <p className="field-error">{passwordErrors.currentPassword}</p>
                )}
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={passwords.newPassword}
                    onChange={handlePasswordChange('newPassword')}
                    aria-invalid={Boolean(passwordErrors.newPassword)}
                  />
                  {passwordErrors.newPassword ? (
                    <p className="field-error">{passwordErrors.newPassword}</p>
                  ) : (
                    <p className="field-hint">Include at least one letter and one number.</p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="confirm-new-password">Confirm new password</label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter the new password"
                    value={passwords.confirmPassword}
                    onChange={handlePasswordChange('confirmPassword')}
                    aria-invalid={Boolean(passwordErrors.confirmPassword)}
                  />
                  {passwordErrors.confirmPassword && (
                    <p className="field-error">{passwordErrors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={changingPassword}>
                  {changingPassword && <LoadingSpinner size="sm" label="Updating password" />}
                  Update password
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
