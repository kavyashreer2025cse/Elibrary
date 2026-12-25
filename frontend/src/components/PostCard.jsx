import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from './Avatar';
import CommentSection from './CommentSection';
import ConfirmModal from './ConfirmModal';
import {
  BookmarkIcon,
  EditIcon,
  FlagIcon,
  HeartIcon,
  MessageIcon,
  MoreIcon,
  SendIcon,
  StarIcon,
  TrashIcon,
} from './Icons';
import './PostCard.css';

function renderCaptionWithHashtags(text = '') {
  const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
  return parts.map((part, i) =>
    part.startsWith('#') ? (
      <Link key={i} to={`/explore?q=${encodeURIComponent(part.slice(1))}`} className="hashtag">
        {part}
      </Link>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default function PostCard({ post, onUpdated, onDeleted, defaultShowComments = false }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [likes, setLikes] = useState(post.likes || []);
  const [bookmarks, setBookmarks] = useState(post.bookmarks || []);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [sharesCount, setSharesCount] = useState(post.sharesCount || 0);
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [menuOpen, setMenuOpen] = useState(false);
  const [burstVisible, setBurstVisible] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    setLikes(post.likes || []);
    setBookmarks(post.bookmarks || []);
    setCommentsCount(post.commentsCount || 0);
    setSharesCount(post.sharesCount || 0);
  }, [post]);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const userId = user?._id;
  const isLiked = Boolean(userId && likes.some((id) => (id?._id || id) === userId));
  const isBookmarked = Boolean(userId && bookmarks.some((id) => (id?._id || id) === userId));
  const canModify = Boolean(userId && (post.user?._id === userId || isAdmin));

  const handleToggleLike = async (forceLike = false) => {
    if (!isAuthenticated) {
      showToast('Please log in to like posts.', 'warning');
      return;
    }
    if (forceLike && isLiked) {
      setBurstVisible(true);
      setTimeout(() => setBurstVisible(false), 680);
      return;
    }
    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      setLikes(data.likes || []);
      if (data.liked && forceLike) {
        setBurstVisible(true);
        setTimeout(() => setBurstVisible(false), 680);
      }
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      showToast('Please log in to bookmark posts.', 'warning');
      return;
    }
    try {
      const { data } = await api.post(`/posts/${post._id}/bookmark`);
      setBookmarks(data.bookmarks || []);
      showToast(data.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/books/${post.book?._id || ''}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(post.book ? shareUrl : window.location.href);
      }
      if (isAuthenticated) {
        const { data } = await api.post(`/posts/${post._id}/share`);
        setSharesCount(data.sharesCount);
      }
      showToast('Link copied to share!', 'success');
    } catch {
      showToast('Could not copy link.', 'error');
    }
  };

  const handleSaveEdit = async () => {
    if (!editCaption.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.put(`/posts/${post._id}`, { caption: editCaption.trim() });
      onUpdated?.(data.post);
      setEditing(false);
      showToast('Post updated!', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await api.delete(`/posts/${post._id}`);
      setConfirmDelete(false);
      onDeleted?.(post._id);
      showToast('Post deleted.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async () => {
    setMenuOpen(false);
    if (!isAuthenticated) {
      showToast('Please log in to report content.', 'warning');
      return;
    }
    try {
      await api.post(`/posts/${post._id}/report`, { reason: 'Reported from feed' });
      showToast('Post reported for moderation.', 'info');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  return (
    <article className="card post-card">
      <div className="post-card-header">
        <Link to={`/profile/${post.user?.username || ''}`} className="post-author-link">
          <Avatar src={post.user?.avatar} name={post.user?.fullName} size={42} />
          <div>
            <span className="post-author-name">{post.user?.fullName || 'Reader'}</span>
            <span className="post-timestamp">
              @{post.user?.username} · {formatTimeAgo(post.createdAt)}
            </span>
          </div>
        </Link>

        <div className="post-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Post options"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <MoreIcon size={18} />
          </button>

          {menuOpen && (
            <div className="post-dropdown">
              {canModify && (
                <>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditCaption(post.caption);
                      setEditing(true);
                    }}
                  >
                    <EditIcon size={15} />
                    Edit Post
                  </button>
                  <button
                    type="button"
                    className="dropdown-item is-danger"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                  >
                    <TrashIcon size={15} />
                    Delete Post
                  </button>
                </>
              )}
              {!canModify && (
                <button type="button" className="dropdown-item" onClick={handleReport}>
                  <FlagIcon size={15} />
                  Report Post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {editing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <textarea
            className="textarea"
            value={editCaption}
            onChange={(e) => setEditCaption(e.target.value)}
            rows={3}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveEdit} disabled={busy}>
              {busy ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      ) : (
        <p className="post-caption">{renderCaptionWithHashtags(post.caption)}</p>
      )}

      {post.book && (
        <Link to={`/books/${post.book._id}`} className="post-book-chip">
          {post.book.coverImage && (
            <img src={getMediaUrl(post.book.coverImage)} alt={post.book.title} className="post-book-thumb" />
          )}
          <div className="post-book-meta">
            <strong>{post.book.title}</strong>
            <span>
              {post.book.author} · {post.book.genre}
            </span>
          </div>
          <span className="badge badge-warning">
            <StarIcon size={11} filled />
            {Number(post.book.averageRating || 0).toFixed(1)}
          </span>
        </Link>
      )}

      {post.image && (
        <div className="post-media" onDoubleClick={() => handleToggleLike(true)} title="Double-click to like">
          <img src={getMediaUrl(post.image)} alt={post.book?.title || 'Community book post'} loading="lazy" />
          {burstVisible && (
            <div className="like-burst-overlay">
              <HeartIcon size={76} filled />
            </div>
          )}
        </div>
      )}

      <div className="post-actions-bar">
        <div className="post-actions-left">
          <button
            type="button"
            className={`action-btn ${isLiked ? 'is-liked' : ''}`}
            onClick={() => handleToggleLike(false)}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
          >
            <HeartIcon size={19} filled={isLiked} />
            <span>{likes.length}</span>
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={() => setShowComments((prev) => !prev)}
            aria-label="Toggle comments"
          >
            <MessageIcon size={19} />
            <span>{commentsCount}</span>
          </button>

          <button
            type="button"
            className={`action-btn ${isBookmarked ? 'is-bookmarked' : ''}`}
            onClick={handleToggleBookmark}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
          >
            <BookmarkIcon size={18} filled={isBookmarked} />
            <span>{bookmarks.length}</span>
          </button>
        </div>

        <button type="button" className="action-btn" onClick={handleShare} aria-label="Share post">
          <SendIcon size={17} />
          {sharesCount > 0 && <span>{sharesCount}</span>}
        </button>
      </div>

      <CommentSection
        postId={post._id}
        expanded={showComments}
        onCountChange={(count) => {
          setCommentsCount(count);
          setShowComments(true);
        }}
      />

      <ConfirmModal
        open={confirmDelete}
        title="Delete this post?"
        message="This will permanently remove your post and all of its comments."
        confirmLabel="Delete Post"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </article>
  );
}
