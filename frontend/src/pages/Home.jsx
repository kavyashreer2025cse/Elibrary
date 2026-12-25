import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import Sidebar from '../components/Sidebar';
import PostCard from '../components/PostCard';
import NotificationItem from '../components/NotificationItem';
import Avatar from '../components/Avatar';
import { PostSkeleton } from '../components/SkeletonCard';
import {
  BookOpenIcon,
  CloseIcon,
  GlobeIcon,
  ImageIcon,
  PollIcon,
} from '../components/Icons';
import './Home.css';

export default function Home() {
  const { user, isAuthenticated, setUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [stats, setStats] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [suggestedReaders, setSuggestedReaders] = useState([]);
  const [books, setBooks] = useState([]);

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [bookId, setBookId] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [posting, setPosting] = useState(false);

  const fetchPosts = useCallback(async (sortMode = 'recent', pageNum = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const { data } = await api.get(`/posts?sort=${sortMode}&page=${pageNum}&limit=6`);
      setPosts((prev) => (append ? [...prev, ...(data.posts || [])] : data.posts || []));
      setHasMore(Boolean(data.hasMore));
      setPage(pageNum);
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not load feed.'), 'error');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [showToast]);

  const fetchSideWidgets = useCallback(async () => {
    try {
      const [booksRes, usersRes] = await Promise.all([
        api.get('/books?limit=30&sort=title'),
        api.get('/users?suggested=true&limit=5'),
      ]);
      setBooks(booksRes.data.books || []);
      setSuggestedReaders(usersRes.data.users || []);

      if (isAuthenticated) {
        const [statsRes, notifRes] = await Promise.all([
          api.get('/users/me/stats'),
          api.get('/notifications?limit=4'),
        ]);
        setStats(statsRes.data || {});
        setNotifications(notifRes.data.notifications || []);
        setUnreadCount(notifRes.data.unreadCount || 0);
      }
    } catch {
      // keep feed usable if secondary widget fails
    }
  }, [isAuthenticated, setUnreadCount]);

  useEffect(() => {
    fetchPosts(sort, 1, false);
  }, [sort, fetchPosts]);

  useEffect(() => {
    fetchSideWidgets();
  }, [fetchSideWidgets]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be smaller than 5MB.', 'warning');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setComposerOpen(true);
  };

  const resetComposer = () => {
    setCaption('');
    setBookId('');
    setImageFile(null);
    setImagePreview('');
    setVisibility('public');
    setComposerOpen(false);
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to share a post.', 'warning');
      return;
    }
    if (!caption.trim()) {
      showToast('Write a thought or review before posting.', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('caption', caption.trim());
    formData.append('visibility', visibility);
    if (bookId) formData.append('bookId', bookId);
    if (imageFile) formData.append('image', imageFile);

    setPosting(true);
    try {
      const { data } = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPosts((prev) => [data.post, ...prev]);
      setStats((prev) => ({ ...prev, postsCount: (prev.postsCount || 0) + 1 }));
      resetComposer();
      showToast('Post shared with the community!', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleFollowToggle = async (targetUser) => {
    if (!isAuthenticated) {
      showToast('Log in to follow readers.', 'warning');
      return;
    }
    try {
      const { data } = await api.post(`/follows/${targetUser._id}`);
      setSuggestedReaders((prev) =>
        prev.map((u) => (u._id === targetUser._id ? { ...u, isFollowing: data.isFollowing } : u))
      );
      setStats((prev) => ({
        ...prev,
        followingCount: Math.max(0, (prev.followingCount || 0) + (data.isFollowing ? 1 : -1)),
      }));
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleMarkNotifRead = async (notifId) => {
    try {
      const { data } = await api.put(`/notifications/${notifId}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === notifId ? { ...n, isRead: true } : n)));
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    }
  };

  return (
    <div className="home-grid page-enter">
      {/* Left Column — Profile Card + Shortcuts */}
      <div className="left-col-wrap sticky-col">
        <Sidebar stats={stats} />
      </div>

      {/* Center Column — Composer + Sort + Feed */}
      <section className="feed-col">
        {isAuthenticated && (
          <div className="card composer-card">
            <div className="composer-top">
              <Avatar src={user?.avatar} name={user?.fullName} size={42} />
              <button
                type="button"
                className="composer-trigger"
                onClick={() => setComposerOpen(true)}
              >
                Share a book quote, review, or reading update...
              </button>
            </div>

            {composerOpen && (
              <form className="composer-expanded" onSubmit={handleCreatePost}>
                <textarea
                  className="textarea"
                  placeholder="What are you reading right now? Use #hashtags to help others discover your note..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={3}
                  autoFocus
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
                  <select
                    className="select"
                    value={bookId}
                    onChange={(e) => setBookId(e.target.value)}
                    aria-label="Tag a book"
                  >
                    <option value="">Tag a book (optional)</option>
                    {books.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.title} — {b.author}
                      </option>
                    ))}
                  </select>

                  <select
                    className="select"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value)}
                    aria-label="Post visibility"
                  >
                    <option value="public">Public</option>
                    <option value="followers">Followers</option>
                  </select>
                </div>

                {imagePreview && (
                  <div className="composer-preview">
                    <img src={imagePreview} alt="Upload preview" />
                    <button
                      type="button"
                      className="composer-preview-remove"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview('');
                      }}
                      aria-label="Remove image"
                    >
                      <CloseIcon size={15} />
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={resetComposer}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={posting}>
                    {posting ? 'Sharing...' : 'Share Post'}
                  </button>
                </div>
              </form>
            )}

            <div className="composer-toolbar">
              <div className="composer-tools-left">
                <label className="composer-tool-btn">
                  <ImageIcon size={17} />
                  <span>Image</span>
                  <input type="file" accept="image/*" hidden onChange={handleImageSelect} />
                </label>
                <button
                  type="button"
                  className="composer-tool-btn"
                  onClick={() => setComposerOpen(true)}
                >
                  <BookOpenIcon size={17} />
                  <span>Book</span>
                </button>
                <Link to="/community" className="composer-tool-btn">
                  <PollIcon size={17} />
                  <span>Poll</span>
                </Link>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                }}
              >
                <GlobeIcon size={14} />
                {visibility === 'public' ? 'Public' : 'Followers'}
              </span>
            </div>
          </div>
        )}

        {/* Sort Strip */}
        <div className="sort-strip">
          <div className="sort-pills">
            {[
              { id: 'recent', label: 'Recent' },
              { id: 'popular', label: 'Popular' },
              ...(isAuthenticated ? [{ id: 'following', label: 'Following' }] : []),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sort-pill ${sort === item.id ? 'is-active' : ''}`}
                onClick={() => setSort(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 500 }}>
            {posts.length} posts
          </span>
        </div>

        {/* Feed Content */}
        {loading ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : posts.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon">
              <BookOpenIcon size={26} />
            </div>
            <h3>No posts in this feed yet</h3>
            <p>
              {sort === 'following'
                ? 'Follow a few readers in the sidebar to see their latest book notes here.'
                : 'Be the first to share a quote, book review, or snapshot of your current read!'}
            </p>
            {sort === 'following' ? (
              <button type="button" className="btn btn-primary" onClick={() => setSort('recent')}>
                Browse Recent Posts
              </button>
            ) : (
              isAuthenticated && (
                <button type="button" className="btn btn-primary" onClick={() => setComposerOpen(true)}>
                  Create First Post
                </button>
              )
            )}
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onUpdated={(updated) =>
                  setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
                }
                onDeleted={(deletedId) => {
                  setPosts((prev) => prev.filter((p) => p._id !== deletedId));
                  setStats((prev) => ({
                    ...prev,
                    postsCount: Math.max(0, (prev.postsCount || 1) - 1),
                  }));
                }}
              />
            ))}

            {hasMore && (
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => fetchPosts(sort, page + 1, true)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading more posts...' : 'Load More Posts'}
              </button>
            )}
          </>
        )}
      </section>

      {/* Right Column — Activity + Suggested Readers */}
      <aside className="right-col-wrap sticky-col">
        <div className="right-stack">
          {isAuthenticated && (
            <div className="card widget-card">
              <div className="section-header" style={{ marginBottom: 10 }}>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Activity</h3>
                <Link to="/notifications" className="see-all-link">
                  See all
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                  Likes, comments, and new followers will appear here.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {notifications.map((n) => (
                    <NotificationItem
                      key={n._id}
                      notification={n}
                      compact
                      onRead={handleMarkNotifRead}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="card widget-card">
            <div className="section-header" style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>Suggested Readers</h3>
              <Link to="/explore?tab=readers" className="see-all-link">
                See all
              </Link>
            </div>
            {suggestedReaders.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                No suggestions right now.
              </p>
            ) : (
              <div className="suggested-list">
                {suggestedReaders.map((reader) => (
                  <div key={reader._id} className="suggested-row">
                    <Link to={`/profile/${reader.username}`}>
                      <Avatar src={reader.avatar} name={reader.fullName} size={38} />
                    </Link>
                    <div className="suggested-info">
                      <Link to={`/profile/${reader.username}`} className="suggested-name">
                        {reader.fullName}
                      </Link>
                      <span className="suggested-sub">
                        {reader.favouriteGenre} · {reader.followersCount || 0} followers
                      </span>
                    </div>
                    {user?._id !== reader._id && (
                      <button
                        type="button"
                        className={`follow-link-btn ${reader.isFollowing ? 'is-following' : ''}`}
                        onClick={() => handleFollowToggle(reader)}
                      >
                        {reader.isFollowing ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
