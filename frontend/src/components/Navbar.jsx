import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import ThemeToggle from './ThemeToggle';
import {
  BellIcon,
  BookOpenIcon,
  CompassIcon,
  EditIcon,
  HomeIcon,
  LibraryIcon,
  LogOutIcon,
  SearchIcon,
  ShieldIcon,
  UsersIcon,
} from './Icons';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout, unreadCount } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <Link to="/" className="brand-link">
              <span className="brand-logo">
                <BookOpenIcon size={18} />
              </span>
              <span className="brand-text">
                Social<span>eLibrary</span>
              </span>
            </Link>

            <form className="navbar-search" onSubmit={handleSearch}>
              <span className="navbar-search-icon">
                <SearchIcon size={16} />
              </span>
              <input
                type="search"
                placeholder="Search books, authors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search books and readers"
              />
            </form>
          </div>

          <nav className="navbar-center" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Home Feed">
              <HomeIcon size={19} />
              <span className="nav-pill-label">Home</span>
            </NavLink>
            <NavLink to="/explore" className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Explore Books">
              <CompassIcon size={19} />
              <span className="nav-pill-label">Explore</span>
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/collections" className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Reading Collections">
                <LibraryIcon size={19} />
                <span className="nav-pill-label">Collections</span>
              </NavLink>
            )}
            <NavLink to="/community" className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Community & Polls">
              <UsersIcon size={19} />
              <span className="nav-pill-label">Community</span>
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/notifications" className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Notifications">
                <BellIcon size={19} />
                <span className="nav-pill-label">Activity</span>
                {unreadCount > 0 && (
                  <span className="nav-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`} title="Admin Dashboard">
                <ShieldIcon size={19} />
                <span className="nav-pill-label">Admin</span>
              </NavLink>
            )}
          </nav>

          <div className="navbar-right">
            <ThemeToggle />

            {isAuthenticated ? (
              <div className="user-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  className="user-chip"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                >
                  <Avatar src={user?.avatar} name={user?.fullName} size={32} />
                  <span className="user-chip-name">{user?.fullName}</span>
                </button>

                {menuOpen && (
                  <div className="user-dropdown">
                    <div className="user-dropdown-head">
                      <strong>{user?.fullName}</strong>
                      <span>@{user?.username}</span>
                    </div>
                    <Link
                      to={`/profile/${user?.username}`}
                      className="dropdown-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UsersIcon size={16} />
                      My Profile
                    </Link>
                    <Link
                      to="/profile-setup"
                      className="dropdown-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <EditIcon size={16} />
                      Edit Profile
                    </Link>
                    <Link
                      to="/collections"
                      className="dropdown-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <LibraryIcon size={16} />
                      My Collections
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="dropdown-item"
                        onClick={() => setMenuOpen(false)}
                      >
                        <ShieldIcon size={16} />
                        Admin Dashboard
                      </Link>
                    )}
                    <button type="button" className="dropdown-item is-danger" onClick={handleLogout}>
                      <LogOutIcon size={16} />
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/login" className="btn btn-secondary btn-sm btn-pill">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm btn-pill">
                  Join
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/" end className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
          <HomeIcon size={20} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/explore" className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
          <CompassIcon size={20} />
          <span>Explore</span>
        </NavLink>
        <NavLink to="/community" className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
          <UsersIcon size={20} />
          <span>Club</span>
        </NavLink>
        {isAuthenticated ? (
          <>
            <NavLink to="/notifications" className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
              <BellIcon size={20} />
              <span>Alerts</span>
              {unreadCount > 0 && <span className="nav-badge" style={{ top: 2, right: 6 }}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </NavLink>
            <NavLink
              to={`/profile/${user?.username}`}
              className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}
            >
              <Avatar src={user?.avatar} name={user?.fullName} size={24} />
              <span>Profile</span>
            </NavLink>
          </>
        ) : (
          <NavLink to="/login" className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
            <UsersIcon size={20} />
            <span>Log in</span>
          </NavLink>
        )}
      </nav>
    </>
  );
}
