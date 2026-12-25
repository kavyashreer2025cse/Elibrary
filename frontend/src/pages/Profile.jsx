import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import BookCard from '../components/BookCard';
import RatingStars from '../components/RatingStars';
import {
  AwardIcon,
  BookmarkIcon,
  BookOpenIcon,
  CloseIcon,
  EditIcon,
  FlameIcon,
  SparklesIcon,
  StarIcon,
} from '../components/Icons';
import './Profile.css';

function renderBadgeIcon(icon) {
  switch (icon) {
    case 'flame':
      return <FlameIcon size={22} />;
    case 'star':
      return <StarIcon size={22} filled />;
    case 'sparkles':
      return <SparklesIcon size={22} />;
    case 'book-open':
      return <BookOpenIcon size={22} />;
    case 'bookmark':
      return <BookmarkIcon size={22} />;
    default:
      return <AwardIcon size={22} />;
  }
}

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [collections, setCollections] = useState([]);
  const [allBadges, setAllBadges] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [loading, setLoading] = useState(true);

  const [modalMode, setModalMode] = useState(null); // 'followers' | 'following'
  const [modalUsers, setModalUsers] = useState([]);

  const identifier = username || currentUser?.username;

  const loadProfile = useCallback(async () => {
    if (!identifier) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/users/${identifier}`);
      setProfile(data.user);
      setPosts(data.posts || []);
      setReviews(data.reviews || []);
      setCollections(data.collections || []);
      setAllBadges(data.allBadges || []);
    } catch (error) {
      showToast(getErrorMessage(error, 'Reader not found.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [identifier, showToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      showToast('Log in to follow readers.', 'warning');
      return;
    }
    try {
      const { data } = await api.post(`/follows/${profile._id}`);
      setProfile((prev) => ({
        ...prev,
        isFollowing: data.isFollowing,
        followersCount: data.followersCount,
      }));
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const openFollowList = async (mode) => {
    setModalMode(mode);
    setModalUsers([]);
    try {
      const { data } = await api.get(`/follows/${profile._id}/${mode}`);
      setModalUsers(data.users || []);
    } catch {
      showToast('Could not load list.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading reader profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="card empty-state">
        <h3>Profile not found</h3>
        <Link to="/explore" className="btn btn-primary">
          Explore Readers
        </Link>
      </div>
    );
  }

  const isOwn = currentUser?._id === profile._id;
  const uniqueBooks = [];
  const seenIds = new Set();
  for (const c of collections) {
    if (c.book && !seenIds.has(c.book._id)) {
      seenIds.add(c.book._id);
      uniqueBooks.push(c.book);
    }
  }

  return (
    <div className="page-enter">
      {/* Profile Hero */}
      <section className="card profile-hero">
        <div className="profile-cover">
          {profile.coverBanner && <img src={getMediaUrl(profile.coverBanner)} alt="" />}
        </div>

        <div className="profile-body">
          <div className="profile-top-row">
            <Avatar src={profile.avatar} name={profile.fullName} size={108} ring />

            <div style={{ display: 'flex', gap: 10, paddingBottom: 4 }}>
              {isOwn ? (
                <Link to="/profile-setup" className="btn btn-secondary">
                  <EditIcon size={16} />
                  Edit Profile
                </Link>
              ) : (
                <button
                  type="button"
                  className={`btn ${profile.isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={handleFollowToggle}
                >
                  {profile.isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>
          </div>

          <div className="profile-identity">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1>{profile.fullName}</h1>
              <span className="badge badge-brand">{profile.favouriteGenre}</span>
              {profile.role === 'admin' && <span className="badge badge-warning">Admin Curator</span>}
            </div>
            <div className="profile-handle">@{profile.username}</div>
          </div>

          <p className="profile-bio">{profile.bio || 'No biography added yet.'}</p>

          <div className="profile-stats-bar">
            <span className="profile-stat-btn">
              <strong>{profile.postsCount || posts.length}</strong> posts
            </span>
            <button type="button" className="profile-stat-btn" onClick={() => openFollowList('followers')}>
              <strong>{profile.followersCount || 0}</strong> followers
            </button>
            <button type="button" className="profile-stat-btn" onClick={() => openFollowList('following')}>
              <strong>{profile.followingCount || 0}</strong> following
            </button>
            <span className="profile-stat-btn">
              <strong>{profile.booksReadCount || 0}</strong> books completed
            </span>
            <span className="profile-stat-btn">
              <FlameIcon size={15} />
              <strong>{profile.readingStreak || 1}</strong> day streak
            </span>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="profile-tabs">
        {[
          { id: 'posts', label: `Posts (${posts.length})` },
          { id: 'reviews', label: `Reviews (${reviews.length})` },
          { id: 'collections', label: `Shelves (${uniqueBooks.length})` },
          { id: 'badges', label: `Achievements (${allBadges.filter((b) => b.earned).length}/${allBadges.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`sort-pill ${activeTab === t.id ? 'is-active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'posts' && (
        posts.length === 0 ? (
          <div className="card empty-state">
            <h3>No posts yet</h3>
            <p>Shared book updates and reading snapshots will appear here.</p>
          </div>
        ) : (
          <div className="profile-posts-grid">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onUpdated={(u) => setPosts((prev) => prev.map((p) => (p._id === u._id ? u : p)))}
                onDeleted={(delId) => setPosts((prev) => prev.filter((p) => p._id !== delId))}
              />
            ))}
          </div>
        )
      )}

      {activeTab === 'reviews' && (
        reviews.length === 0 ? (
          <div className="card empty-state">
            <h3>No reviews yet</h3>
            <p>Book ratings and written thoughts will show up here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {reviews.map((rev) => (
              <Link
                key={rev._id}
                to={`/books/${rev.book?._id}`}
                className="card card-hover"
                style={{ padding: 18, display: 'flex', gap: 16, alignItems: 'flex-start' }}
              >
                {rev.book?.coverImage && (
                  <img
                    src={getMediaUrl(rev.book.coverImage)}
                    alt={rev.book.title}
                    style={{ width: 58, height: 84, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <strong style={{ fontSize: '1.02rem' }}>{rev.book?.title}</strong>
                    <RatingStars value={rev.rating} size={15} />
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                    {rev.book?.author} · {formatTimeAgo(rev.createdAt)}
                  </div>
                  {rev.title && <h4 style={{ fontSize: '0.94rem', marginBottom: 4 }}>{rev.title}</h4>}
                  <p className="text-secondary" style={{ fontSize: '0.89rem' }}>
                    {rev.comment}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )
      )}

      {activeTab === 'collections' && (
        uniqueBooks.length === 0 ? (
          <div className="card empty-state">
            <h3>No books shelved yet</h3>
            <p>Explore the library to build Want to Read and Favourite collections.</p>
          </div>
        ) : (
          <div className="books-grid">
            {uniqueBooks.map((book) => (
              <BookCard key={book._id} book={book} />
            ))}
          </div>
        )
      )}

      {activeTab === 'badges' && (
        <div className="badges-grid">
          {allBadges.map((b) => (
            <div key={b.badgeKey} className={`card badge-card ${b.earned ? 'is-earned' : ''}`}>
              <span className="badge-icon-orb">{renderBadgeIcon(b.icon)}</span>
              <div>
                <h4 style={{ fontSize: '0.96rem', fontWeight: 700, marginBottom: 3 }}>
                  {b.title}
                </h4>
                <p className="text-secondary" style={{ fontSize: '0.8rem', lineHeight: 1.4 }}>
                  {b.description}
                </p>
                <span
                  className={`badge ${b.earned ? 'badge-success' : ''}`}
                  style={{ marginTop: 6, background: b.earned ? undefined : 'var(--bg-surface-soft)' }}
                >
                  {b.earned ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Followers / Following Modal */}
      {modalMode && (
        <div className="modal-overlay" onClick={() => setModalMode(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ textTransform: 'capitalize' }}>{modalMode}</h3>
              <button type="button" className="icon-btn" onClick={() => setModalMode(null)}>
                <CloseIcon size={18} />
              </button>
            </div>
            {modalUsers.length === 0 ? (
              <p className="text-muted" style={{ textAlign: 'center', padding: '18px 0' }}>
                No readers in this list yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {modalUsers.map((u) => (
                  <Link
                    key={u._id}
                    to={`/profile/${u.username}`}
                    onClick={() => setModalMode(null)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 8,
                      borderRadius: 12,
                    }}
                  >
                    <Avatar src={u.avatar} name={u.fullName} size={42} />
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.92rem' }}>{u.fullName}</strong>
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                        @{u.username}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
