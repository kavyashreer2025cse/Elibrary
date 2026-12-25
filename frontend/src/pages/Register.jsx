import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import ThemeToggle from '../components/ThemeToggle';
import { BookOpenIcon, SparklesIcon } from '../components/Icons';
import './Auth.css';

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const { fullName, username, email, password, confirmPassword } = form;
    if (!fullName.trim() || !username.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username.trim())) {
      setError('Username must be 3-30 characters (letters, numbers, dots, underscores only).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      showToast('Account created! Let’s personalize your reader profile.', 'success');
      navigate('/profile-setup', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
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
              Join Our Reading Community
            </span>
            <h1>Build Your Digital Bookshelf & Meet Readers.</h1>
            <p>
              Organize Want to Read shelves, earn reading streak badges, upvote helpful reviews, and share your favourite chapters visually.
            </p>
          </div>

          <div className="auth-stat-row">
            <div className="auth-stat-glass">
              <strong>4 Shelves</strong>
              <span>Smart lists</span>
            </div>
            <div className="auth-stat-glass">
              <strong>6 Badges</strong>
              <span>Achievements</span>
            </div>
            <div className="auth-stat-glass">
              <strong>100% Free</strong>
              <span>Open library</span>
            </div>
          </div>
        </section>

        <section className="auth-form-panel">
          <h2>Create your account</h2>
          <p className="auth-subtitle">Start discovering and sharing books in seconds.</p>

          {error && <div className="form-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-fullName">
                Full Name
              </label>
              <input
                id="reg-fullName"
                name="fullName"
                type="text"
                className="input"
                placeholder="Maya Lin"
                value={form.fullName}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-username">
                Username
              </label>
              <input
                id="reg-username"
                name="username"
                type="text"
                className="input"
                placeholder="maya.reads"
                value={form.username}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="input"
                placeholder="maya@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  className="input"
                  placeholder="Min. 6 chars"
                  value={form.password}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type="password"
                  className="input"
                  placeholder="Re-enter"
                  value={form.confirmPassword}
                  onChange={handleChange}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
