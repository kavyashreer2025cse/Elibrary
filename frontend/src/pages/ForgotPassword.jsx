import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../utils/format';
import ThemeToggle from '../components/ThemeToggle';
import { BookOpenIcon } from '../components/Icons';
import './Auth.css';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) return setError('Please enter your email address.');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setResetToken(data.resetToken || '');
      setMessage(data.message);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!resetToken.trim() || !newPassword || !confirmPassword) {
      return setError('All fields are required.');
    }
    setBusy(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim(),
        resetToken: resetToken.trim(),
        newPassword,
        confirmPassword,
      });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1400);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-theme-float">
        <ThemeToggle />
      </div>
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />

      <div className="auth-shell" style={{ maxWidth: 480, gridTemplateColumns: '1fr' }}>
        <section className="auth-form-panel">
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, marginBottom: 4 }}>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: 'var(--brand-gradient)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BookOpenIcon size={16} />
            </span>
            <span>Social eLibrary</span>
          </Link>

          <h2>{step === 1 ? 'Reset your password' : 'Set a new password'}</h2>
          <p className="auth-subtitle">
            {step === 1
              ? 'Enter your account email to generate a basic reset code.'
              : 'Enter your reset code and choose a new password.'}
          </p>

          {error && <div className="form-error">{error}</div>}
          {message && <div className="form-success">{message}</div>}

          {step === 1 ? (
            <form className="auth-form" onSubmit={handleRequestToken}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-email">
                  Registered Email
                </label>
                <input
                  id="fp-email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? 'Generating code...' : 'Get Reset Code'}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleReset}>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-token">
                  Reset Code
                </label>
                <input
                  id="fp-token"
                  type="text"
                  className="input"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-new">
                  New Password
                </label>
                <input
                  id="fp-new"
                  type="password"
                  className="input"
                  placeholder="Min. 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fp-confirm">
                  Confirm New Password
                </label>
                <input
                  id="fp-confirm"
                  type="password"
                  className="input"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
                {busy ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <p className="auth-footer">
            Remembered your password? <Link to="/login">Back to sign in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
