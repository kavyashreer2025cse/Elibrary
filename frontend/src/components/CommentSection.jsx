import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from './Avatar';
import { CloseIcon, SendIcon } from './Icons';
import './CommentSection.css';

export default function CommentSection({ postId, expanded = false, onCountChange }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    if (!expanded || loaded) return;
    let active = true;
    api
      .get(`/comments/${postId}`)
      .then(({ data }) => {
        if (active) {
          setComments(data.comments || []);
          setLoaded(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [expanded, loaded, postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to leave a comment.', 'warning');
      return;
    }
    if (!text.trim()) return;

    setSubmitting(true);
    try {
      const { data } = await api.post(`/comments/${postId}`, {
        text: text.trim(),
        parentComment: replyTo?._id || null,
      });
      setComments((prev) => [...prev, data.comment]);
      setLoaded(true);
      setText('');
      setReplyTo(null);
      onCountChange?.(data.commentsCount);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (commentId) => {
    if (!editText.trim()) return;
    try {
      const { data } = await api.put(`/comments/${commentId}`, { text: editText.trim() });
      setComments((prev) => prev.map((c) => (c._id === commentId ? data.comment : c)));
      setEditingId(null);
      setEditText('');
      showToast('Comment updated.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleDelete = async (commentId) => {
    try {
      const { data } = await api.delete(`/comments/${commentId}`);
      setComments((prev) =>
        prev.filter((c) => c._id !== commentId && c.parentComment !== commentId)
      );
      onCountChange?.(data.commentsCount);
      showToast('Comment deleted.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleReport = async (commentId) => {
    try {
      await api.post(`/comments/${commentId}/report`, { reason: 'Flagged by reader' });
      showToast('Comment reported for review.', 'info');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const topLevel = comments.filter((c) => !c.parentComment);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parentComment) {
      const key = typeof c.parentComment === 'string' ? c.parentComment : c.parentComment._id;
      acc[key] = acc[key] || [];
      acc[key].push(c);
    }
    return acc;
  }, {});

  const renderComment = (comment, isReply = false) => {
    const canModify = user && (comment.user?._id === user._id || isAdmin);
    const isEditing = editingId === comment._id;

    return (
      <div key={comment._id}>
        <div className="comment-item">
          <Link to={`/profile/${comment.user?.username || ''}`}>
            <Avatar src={comment.user?.avatar} name={comment.user?.fullName} size={isReply ? 28 : 32} />
          </Link>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="comment-bubble">
              <div className="comment-meta">
                <Link to={`/profile/${comment.user?.username || ''}`} className="comment-author">
                  {comment.user?.fullName || 'Reader'}
                </Link>
                <span className="comment-time">{formatTimeAgo(comment.createdAt)}</span>
              </div>

              {isEditing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                  <input
                    className="input"
                    style={{ padding: '7px 10px', fontSize: '0.86rem' }}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleUpdate(comment._id)}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleUpdate(comment._id)}>
                      Save
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="comment-text">{comment.text}</p>
              )}
            </div>

            {isAuthenticated && !isEditing && (
              <div className="comment-actions">
                {!isReply && (
                  <button
                    type="button"
                    className="comment-action-btn"
                    onClick={() => setReplyTo(comment)}
                  >
                    Reply
                  </button>
                )}
                {canModify ? (
                  <>
                    <button
                      type="button"
                      className="comment-action-btn"
                      onClick={() => {
                        setEditingId(comment._id);
                        setEditText(comment.text);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="comment-action-btn is-danger"
                      onClick={() => handleDelete(comment._id)}
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="comment-action-btn"
                    onClick={() => handleReport(comment._id)}
                  >
                    Report
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {!isReply && repliesByParent[comment._id]?.length > 0 && (
          <div className="comment-reply-wrap">
            {repliesByParent[comment._id].map((r) => renderComment(r, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="comment-section">
      {expanded && topLevel.length > 0 && (
        <div className="comment-list">{topLevel.map((c) => renderComment(c))}</div>
      )}

      {expanded && loaded && topLevel.length === 0 && (
        <p className="text-muted" style={{ fontSize: '0.84rem', paddingLeft: 4 }}>
          No comments yet. Start the book conversation!
        </p>
      )}

      {replyTo && (
        <div className="reply-banner">
          <span>
            Replying to <strong>{replyTo.user?.fullName}</strong>
          </span>
          <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      <form className="comment-input-row" onSubmit={handleSubmit}>
        <Avatar src={user?.avatar} name={user?.fullName || 'G'} size={34} />
        <div className="comment-input-wrap">
          <input
            type="text"
            placeholder={
              isAuthenticated
                ? replyTo
                  ? `Reply to ${replyTo.user?.fullName}...`
                  : 'Write your comment...'
                : 'Log in to write a comment...'
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={submitting}
          />
          <button
            type="submit"
            className="comment-send-btn"
            disabled={!text.trim() || submitting}
            aria-label="Send comment"
          >
            <SendIcon size={15} />
          </button>
        </div>
      </form>
    </div>
  );
}
