import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import ThemeToggle from '../components/ThemeToggle';
import { BookOpenIcon, SparklesIcon } from '../components/Icons';
import './Auth.css';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email (or username) and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.fullName}!`, 'success');
      navigate(user.role === 'admin' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-theme-float">
        <ThemeToggle />
      </div>
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />

      <div className="auth-shell">
        <section className="auth-visual">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-badge">
              <BookOpenIcon size={20} />
            </span>
            <span>Social eLibrary</span>
          </Link>

          <div className="auth-visual-copy">
            <span className="auth-eyebrow">
              <SparklesIcon size={13} />
              Instagram + Digital Library
            </span>
            <h1>Where Every Page Sparks a Conversation.</h1>
            <p>
              Discover curated reads, share visual book notes, review your favourites, vote in monthly polls, and build your personal reading community.
            </p>
          </div>

          <div className="auth-stat-row">
            <div className="auth-stat-glass">
              <strong>Borrow</strong>
              <span>Digital shelves</span>
            </div>
            <div className="auth-stat-glass">
              <strong>Share</strong>
              <span>Visual feed</span>
            </div>
            <div className="auth-stat-glass">
              <strong>Connect</strong>
              <span>Book clubs</span>
            </div>
          </div>
        </section>

        <section className="auth-form-panel">
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in to continue your reading journey.</p>

          {error && <div className="form-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email or Username
              </label>
              <input
                id="login-email"
                type="text"
                className="input"
                placeholder="you@example.com or maya.reads"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" htmlFor="login-password">
                  Password
                </label>
                <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--brand-primary)', fontWeight: 600 }}>
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="demo-box">
            <span className="demo-box-label">Quick Demo Accounts (Seeded)</span>
            <div className="demo-btns">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('maya@socialelibrary.com')}
              >
                Member: Maya
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => fillDemo('admin@socialelibrary.com')}
              >
                Admin: Clara
              </button>
            </div>
          </div>

          <p className="auth-footer">
            New to Social eLibrary? <Link to="/register">Create an account</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
