import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from '../components/Avatar';
import {
  CloseIcon,
  MessageIcon,
  PlusIcon,
  PollIcon,
  SendIcon,
  ThumbsUpIcon,
  TrashIcon,
} from '../components/Icons';
import './Community.css';

export default function Community() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [openReplies, setOpenReplies] = useState({});
  const [replyTexts, setReplyTexts] = useState({});

  // Create Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState('poll');
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [submitting, setSubmitting] = useState(false);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === 'all' ? '' : `?type=${filter}`;
      const { data } = await api.get(`/polls${qs}`);
      setItems(data.polls || []);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    loadPolls();
  }, [loadPolls]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!question.trim()) return showToast('Enter a question or discussion title.', 'warning');
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (type === 'poll' && cleanOptions.length < 2) {
      return showToast('Please add at least 2 poll options.', 'warning');
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/polls', {
        type,
        question: question.trim(),
        description: description.trim(),
        options: type === 'poll' ? cleanOptions : [],
      });
      setItems((prev) => [data.poll, ...prev]);
      setModalOpen(false);
      setQuestion('');
      setDescription('');
      setOptions(['', '']);
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (pollId, optionId) => {
    if (!isAuthenticated) return showToast('Log in to vote in polls.', 'warning');
    try {
      const { data } = await api.post(`/polls/${pollId}/vote`, { optionId });
      setItems((prev) => prev.map((p) => (p._id === pollId ? data.poll : p)));
      showToast('Vote recorded!', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleUpvote = async (pollId) => {
    if (!isAuthenticated) return showToast('Log in to upvote.', 'warning');
    try {
      const { data } = await api.post(`/polls/${pollId}/upvote`);
      setItems((prev) =>
        prev.map((p) => (p._id === pollId ? { ...p, upvotes: data.upvotes } : p))
      );
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleReply = async (e, pollId) => {
    e.preventDefault();
    if (!isAuthenticated) return showToast('Log in to join discussions.', 'warning');
    const text = (replyTexts[pollId] || '').trim();
    if (!text) return;
    try {
      const { data } = await api.post(`/polls/${pollId}/reply`, { text });
      setItems((prev) => prev.map((p) => (p._id === pollId ? data.poll : p)));
      setReplyTexts((prev) => ({ ...prev, [pollId]: '' }));
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleDelete = async (pollId) => {
    try {
      await api.delete(`/polls/${pollId}`);
      setItems((prev) => prev.filter((p) => p._id !== pollId));
      showToast('Removed.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  return (
    <div className="page-enter" style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="community-header">
        <div>
          <h1>Community & Polls</h1>
          <p className="text-secondary">
            Vote on monthly group reads, swap favourites, and debate bookish topics.
          </p>
        </div>
        {isAuthenticated && (
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <PlusIcon size={17} />
            New Poll / Topic
          </button>
        )}
      </div>

      <div className="sort-pills" style={{ marginBottom: 20 }}>
        {[
          { id: 'all', label: 'All Activity' },
          { id: 'poll', label: 'Polls' },
          { id: 'discussion', label: 'Discussions' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`sort-pill ${filter === t.id ? 'is-active' : ''}`}
            onClick={() => setFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-screen">
          <div className="spinner" />
          <p>Loading community...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <PollIcon size={26} />
          </div>
          <h3>No polls or discussions yet</h3>
          <p>Kick off a poll for next month’s book club pick!</p>
        </div>
      ) : (
        <div className="community-list">
          {items.map((item) => {
            const totalVotes = (item.options || []).reduce(
              (sum, opt) => sum + (opt.votes?.length || 0),
              0
            );
            const userVotedOption =
              user &&
              (item.options || []).find((opt) =>
                (opt.votes || []).some((v) => (v?._id || v) === user._id)
              );
            const hasVoted = Boolean(userVotedOption);
            const upvoted = Boolean(
              user && (item.upvotes || []).some((u) => (u?._id || u) === user._id)
            );
            const canDelete = Boolean(user && (item.creator?._id === user._id || isAdmin));
            const repliesOpen = Boolean(openReplies[item._id]);

            return (
              <article key={item._id} className="card poll-card">
                <div className="poll-card-header">
                  <Link
                    to={`/profile/${item.creator?.username || ''}`}
                    style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                  >
                    <Avatar src={item.creator?.avatar} name={item.creator?.fullName} size={38} />
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                        {item.creator?.fullName}
                      </strong>
                      <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </div>
                  </Link>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`badge ${item.type === 'poll' ? 'badge-brand' : 'badge-success'}`}>
                      {item.type === 'poll' ? 'Community Poll' : 'Discussion'}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: 'var(--accent-rose)' }}
                        onClick={() => handleDelete(item._id)}
                        title="Delete"
                      >
                        <TrashIcon size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="poll-question">{item.question}</h3>
                {item.description && <p className="poll-desc">{item.description}</p>}

                {item.type === 'poll' && (
                  <div className="poll-options">
                    {item.options.map((opt) => {
                      const votes = opt.votes?.length || 0;
                      const pct = totalVotes ? Math.round((votes / totalVotes) * 100) : 0;
                      const isSelected = userVotedOption?._id === opt._id;
                      return (
                        <button
                          key={opt._id}
                          type="button"
                          className={`poll-option-btn ${isSelected ? 'is-voted' : ''}`}
                          onClick={() => !hasVoted && handleVote(item._id, opt._id)}
                          disabled={hasVoted}
                        >
                          {hasVoted && (
                            <span className="poll-option-fill" style={{ width: `${pct}%` }} />
                          )}
                          <span className="poll-option-label">
                            {opt.text} {isSelected ? '✓' : ''}
                          </span>
                          {hasVoted && (
                            <span className="poll-option-pct">
                              {pct}% ({votes})
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <span className="text-muted" style={{ fontSize: '0.79rem', marginTop: 2 }}>
                      {totalVotes} total {totalVotes === 1 ? 'vote' : 'votes'}
                      {hasVoted ? ' · You voted' : ' · Click an option to vote'}
                    </span>
                  </div>
                )}

                <div className="poll-footer">
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${upvoted ? 'btn-soft' : 'btn-ghost'}`}
                      onClick={() => handleUpvote(item._id)}
                    >
                      <ThumbsUpIcon size={14} filled={upvoted} />
                      Upvote ({item.upvotes?.length || 0})
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() =>
                        setOpenReplies((prev) => ({ ...prev, [item._id]: !prev[item._id] }))
                      }
                    >
                      <MessageIcon size={15} />
                      Replies ({item.replies?.length || 0})
                    </button>
                  </div>
                </div>

                {repliesOpen && (
                  <div className="poll-replies">
                    {(item.replies || []).length === 0 ? (
                      <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                        No replies yet. Add your voice!
                      </p>
                    ) : (
                      item.replies.map((r, i) => (
                        <div key={r._id || i} style={{ display: 'flex', gap: 10 }}>
                          <Avatar src={r.user?.avatar} name={r.user?.fullName} size={28} />
                          <div style={{ flex: 1 }}>
                            <strong style={{ fontSize: '0.84rem' }}>{r.user?.fullName}</strong>{' '}
                            <span className="text-muted" style={{ fontSize: '0.74rem' }}>
                              {formatTimeAgo(r.createdAt)}
                            </span>
                            <p style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                              {r.text}
                            </p>
                          </div>
                        </div>
                      ))
                    )}

                    <form
                      onSubmit={(e) => handleReply(e, item._id)}
                      style={{ display: 'flex', gap: 8, marginTop: 4 }}
                    >
                      <input
                        type="text"
                        className="input"
                        style={{ borderRadius: 99, padding: '8px 14px', fontSize: '0.86rem' }}
                        placeholder="Add your thoughts..."
                        value={replyTexts[item._id] || ''}
                        onChange={(e) =>
                          setReplyTexts((prev) => ({ ...prev, [item._id]: e.target.value }))
                        }
                      />
                      <button type="submit" className="btn btn-primary btn-sm btn-pill">
                        <SendIcon size={14} />
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Poll / Discussion Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Start a Poll or Discussion</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${type === 'poll' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setType('poll')}
                >
                  Reading Poll
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${type === 'discussion' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setType('discussion')}
                >
                  Discussion Topic
                </button>
              </div>

              <div className="form-group">
                <label className="form-label">Question / Topic</label>
                <input
                  type="text"
                  className="input"
                  placeholder={
                    type === 'poll'
                      ? 'Which book should we read next month?'
                      : 'What makes a villain unforgettable?'
                  }
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add context for the community..."
                />
              </div>

              {type === 'poll' && (
                <div className="form-group">
                  <label className="form-label">Poll Options (2–6)</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {options.map((opt, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          className="input"
                          placeholder={`Option ${idx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...options];
                            next[idx] = e.target.value;
                            setOptions(next);
                          }}
                        />
                        {options.length > 2 && (
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                          >
                            <CloseIcon size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    {options.length < 6 && (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={{ alignSelf: 'flex-start' }}
                        onClick={() => setOptions([...options, ''])}
                      >
                        <PlusIcon size={14} /> Add Option
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
