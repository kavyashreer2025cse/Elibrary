import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMediaUrl } from '../services/api';
import Avatar from './Avatar';
import {
  AwardIcon,
  BookmarkIcon,
  BookOpenIcon,
  CompassIcon,
  FlameIcon,
  HeartIcon,
  PollIcon,
} from './Icons';
import './Sidebar.css';

export default function Sidebar({ stats = {} }) {
  const { user, isAuthenticated } = useAuth();

  const shortcuts = [
    {
      label: 'Want to Read',
      to: '/collections?tab=Want%20to%20Read',
      bg: 'linear-gradient(135deg, #2563eb, #4f86f7)',
      icon: <BookmarkIcon size={16} />,
    },
    {
      label: 'Currently Reading',
      to: '/collections?tab=Currently%20Reading',
      bg: 'linear-gradient(135deg, #0ea5e9, #06b6d4)',
      icon: <BookOpenIcon size={16} />,
    },
    {
      label: 'Completed Books',
      to: '/collections?tab=Completed',
      bg: 'linear-gradient(135deg, #10b981, #059669)',
      icon: <AwardIcon size={16} />,
    },
    {
      label: 'Favourite Books',
      to: '/collections?tab=Favourite%20Books',
      bg: 'linear-gradient(135deg, #f43f5e, #ec4899)',
      icon: <HeartIcon size={16} />,
    },
    {
      label: 'Community Polls',
      to: '/community',
      bg: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
      icon: <PollIcon size={16} />,
    },
    {
      label: 'Explore Library',
      to: '/explore',
      bg: 'linear-gradient(135deg, #0f2544, #334155)',
      icon: <CompassIcon size={16} />,
    },
  ];

  return (
    <aside className="sidebar-stack">
      {isAuthenticated ? (
        <div className="card profile-mini-card">
          <div className="profile-mini-banner">
            {user?.coverBanner && <img src={getMediaUrl(user.coverBanner)} alt="" />}
          </div>
          <div className="profile-mini-avatar-wrap">
            <Avatar src={user?.avatar} name={user?.fullName} size={68} ring />
          </div>
          <div className="profile-mini-info">
            <div className="profile-mini-name">{user?.fullName}</div>
            <div className="profile-mini-handle">@{user?.username}</div>
          </div>

          <div className="profile-mini-stats">
            <div className="profile-mini-stat">
              <strong>{stats.postsCount ?? 0}</strong>
              <span>Posts</span>
            </div>
            <div className="profile-mini-stat">
              <strong>{stats.followersCount ?? 0}</strong>
              <span>Followers</span>
            </div>
            <div className="profile-mini-stat">
              <strong>{stats.followingCount ?? 0}</strong>
              <span>Following</span>
            </div>
          </div>

          <div className="profile-mini-cta">
            <Link to={`/profile/${user?.username}`} className="btn btn-primary btn-block">
              My Profile
            </Link>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                marginTop: 10,
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
              }}
            >
              <FlameIcon size={14} />
              <span>{user?.readingStreak || 1} day reading streak</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 22, textAlign: 'center' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: 'var(--brand-gradient)',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <BookOpenIcon size={24} />
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>Welcome, Reader!</h3>
          <p className="text-secondary" style={{ fontSize: '0.86rem', marginBottom: 16 }}>
            Join Social eLibrary to share book notes, borrow reads, vote in polls, and connect with fellow book lovers.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Link to="/register" className="btn btn-primary btn-block">
              Create Account
            </Link>
            <Link to="/login" className="btn btn-secondary btn-block">
              Sign In
            </Link>
          </div>
        </div>
      )}

      <div className="card shortcuts-card">
        <div className="section-header" style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Your Shortcuts</h3>
          <Link to="/collections" className="see-all-link">
            See all
          </Link>
        </div>
        <div className="shortcuts-list">
          {shortcuts.map((item) => (
            <Link key={item.label} to={item.to} className="shortcut-item">
              <span className="shortcut-icon" style={{ background: item.bg }}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
