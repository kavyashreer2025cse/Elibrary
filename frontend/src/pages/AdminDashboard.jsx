import { useCallback, useEffect, useState } from 'react';
import api, { getMediaUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import { BOOK_GENRES, formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import { CloseIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon } from '../components/Icons';
import './AdminDashboard.css';

const EMPTY_BOOK = {
  title: '',
  author: '',
  genre: 'Sci-Fi',
  isbn: '',
  publishedYear: '',
  pages: '',
  totalCopies: 5,
  description: '',
};

export default function AdminDashboard() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState({ stats: {}, popularBooks: [], activeMembers: [] });
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [moderation, setModeration] = useState({ posts: [], reportedComments: [], reportedReviews: [] });
  const [loading, setLoading] = useState(true);

  // Book Modal
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK);
  const [coverFile, setCoverFile] = useState(null);
  const [savingBook, setSavingBook] = useState(false);

  // Confirm delete
  const [confirmState, setConfirmState] = useState({ open: false, type: '', id: '', label: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, booksRes, memRes, modRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/books?limit=100&sort=newest'),
        api.get('/admin/members'),
        api.get('/admin/moderation'),
      ]);
      setOverview(ovRes.data);
      setBooks(booksRes.data.books || []);
      setMembers(memRes.data.members || []);
      setModeration(modRes.data);
    } catch (error) {
      showToast(getErrorMessage(error, 'Failed to load admin data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSearchMembers = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.get(`/admin/members?q=${encodeURIComponent(memberSearch.trim())}`);
      setMembers(data.members || []);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleToggleMember = async (memberId) => {
    try {
      const { data } = await api.put(`/admin/members/${memberId}/toggle-status`);
      setMembers((prev) =>
        prev.map((m) => (m._id === memberId ? { ...m, isActive: data.member.isActive } : m))
      );
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const openAddBook = () => {
    setEditingBook(null);
    setBookForm(EMPTY_BOOK);
    setCoverFile(null);
    setBookModalOpen(true);
  };

  const openEditBook = (book) => {
    setEditingBook(book);
    setBookForm({
      title: book.title || '',
      author: book.author || '',
      genre: book.genre || 'Sci-Fi',
      isbn: book.isbn || '',
      publishedYear: book.publishedYear || '',
      pages: book.pages || '',
      totalCopies: book.totalCopies ?? 5,
      description: book.description || '',
    });
    setCoverFile(null);
    setBookModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.author.trim() || !bookForm.description.trim()) {
      return showToast('Title, author, and description are required.', 'warning');
    }
    const fd = new FormData();
    Object.entries(bookForm).forEach(([k, v]) => fd.append(k, v));
    if (coverFile) fd.append('coverImage', coverFile);

    setSavingBook(true);
    try {
      if (editingBook) {
        const { data } = await api.put(`/books/${editingBook._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setBooks((prev) => prev.map((b) => (b._id === editingBook._id ? data.book : b)));
        showToast('Book updated!', 'success');
      } else {
        const { data } = await api.post('/books', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setBooks((prev) => [data.book, ...prev]);
        showToast('Book added to the library!', 'success');
      }
      setBookModalOpen(false);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSavingBook(false);
    }
  };

  const executeDelete = async () => {
    const { type, id } = confirmState;
    try {
      if (type === 'book') {
        await api.delete(`/books/${id}`);
        setBooks((prev) => prev.filter((b) => b._id !== id));
      } else if (type === 'post') {
        await api.delete(`/posts/${id}`);
        setModeration((prev) => ({ ...prev, posts: prev.posts.filter((p) => p._id !== id) }));
      } else if (type === 'comment') {
        await api.delete(`/comments/${id}`);
        setModeration((prev) => ({
          ...prev,
          reportedComments: prev.reportedComments.filter((c) => c._id !== id),
        }));
      } else if (type === 'review') {
        await api.delete(`/reviews/${id}`);
        setModeration((prev) => ({
          ...prev,
          reportedReviews: prev.reportedReviews.filter((r) => r._id !== id),
        }));
      }
      showToast('Removed successfully.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setConfirmState({ open: false, type: '', id: '', label: '' });
    }
  };

  const handleDismiss = async (type, id) => {
    try {
      await api.put(`/admin/dismiss/${type}/${id}`);
      if (type === 'post') {
        setModeration((prev) => ({
          ...prev,
          posts: prev.posts.map((p) => (p._id === id ? { ...p, isReported: false } : p)),
        }));
      } else if (type === 'comment') {
        setModeration((prev) => ({
          ...prev,
          reportedComments: prev.reportedComments.filter((c) => c._id !== id),
        }));
      } else {
        setModeration((prev) => ({
          ...prev,
          reportedReviews: prev.reportedReviews.filter((r) => r._id !== id),
        }));
      }
      showToast('Report dismissed.', 'info');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading admin console...</p>
      </div>
    );
  }

  const { stats } = overview;

  return (
    <div className="page-enter">
      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="text-secondary">
            Manage catalog books, community members, and content moderation.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddBook}>
          <PlusIcon size={17} />
          Add New Book
        </button>
      </div>

      <div className="sort-pills" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'books', label: `Books (${books.length})` },
          { id: 'members', label: `All Accounts (${members.length})` },
          { id: 'moderation', label: `Moderation (${stats.reportedCount || 0} flagged)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`sort-pill ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="admin-stats-grid">
            <div className="card admin-stat-card">
              <span>Registered Members</span>
              <strong>{stats.totalMembers ?? 0}</strong>
            </div>
            <div className="card admin-stat-card">
              <span>Library Books</span>
              <strong>{stats.totalBooks ?? 0}</strong>
            </div>
            <div className="card admin-stat-card">
              <span>Community Posts</span>
              <strong>{stats.totalPosts ?? 0}</strong>
            </div>
            <div className="card admin-stat-card">
              <span>Book Reviews</span>
              <strong>{stats.totalReviews ?? 0}</strong>
            </div>
          </div>

          <div className="admin-overview-grid">
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14 }}>
                Most Popular Books
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(overview.popularBooks || []).map((b) => (
                  <div key={b._id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img
                      src={getMediaUrl(b.coverImage)}
                      alt={b.title}
                      style={{ width: 38, height: 52, borderRadius: 6, objectFit: 'cover' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.9rem' }}>{b.title}</strong>
                      <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                        {b.author} · {b.genre}
                      </span>
                    </div>
                    <span className="badge badge-brand">{b.borrowCount} borrows</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14 }}>
                Most Active Readers
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(overview.activeMembers || []).map((m) => (
                  <div key={m._id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar src={m.avatar} name={m.fullName} size={38} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.9rem' }}>{m.fullName}</strong>
                      <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                        @{m.username} · {m.favouriteGenre}
                      </span>
                    </div>
                    <span className="badge badge-success">{m.booksReadCount} read</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {tab === 'books' && (
        <div className="card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Genre</th>
                <th>Copies</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {b.coverImage && (
                        <img
                          src={getMediaUrl(b.coverImage)}
                          alt={b.title}
                          style={{ width: 34, height: 48, borderRadius: 6, objectFit: 'cover' }}
                        />
                      )}
                      <div>
                        <strong style={{ display: 'block' }}>{b.title}</strong>
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                          {b.author}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-brand">{b.genre}</span></td>
                  <td>{b.availableCopies} / {b.totalCopies}</td>
                  <td>{Number(b.averageRating || 0).toFixed(1)} ★ ({b.reviewsCount})</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditBook(b)}>
                        <EditIcon size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() =>
                          setConfirmState({ open: true, type: 'book', id: b._id, label: b.title })
                        }
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'members' && (
        <div className="card admin-table-wrap">
          <form onSubmit={handleSearchMembers} style={{ display: 'flex', gap: 10, marginBottom: 16, maxWidth: 420 }}>
            <input
              type="search"
              className="input"
              placeholder="Search name, username, or email..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              <SearchIcon size={16} />
            </button>
          </form>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar src={m.avatar} name={m.fullName} size={34} />
                      <div>
                        <strong style={{ display: 'block' }}>{m.fullName}</strong>
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>@{m.username}</span>
                      </div>
                    </div>
                  </td>
                  <td>{m.email}</td>
                  <td><span className="badge badge-brand">{m.role}</span></td>
                  <td>
                    <span className={`badge ${m.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {m.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td>
                    {m.role !== 'admin' && (
                      <button
                        type="button"
                        className={`btn btn-sm ${m.isActive ? 'btn-danger' : 'btn-primary'}`}
                        onClick={() => handleToggleMember(m._id)}
                      >
                        {m.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'moderation' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card admin-table-wrap">
            <h3 style={{ marginBottom: 12 }}>Community Posts</h3>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Author</th>
                  <th>Caption</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {moderation.posts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.user?.fullName}</strong>
                      <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                        {formatTimeAgo(p.createdAt)}
                      </div>
                    </td>
                    <td style={{ maxWidth: 360 }}>{p.caption}</td>
                    <td>
                      {p.isReported ? (
                        <span className="badge badge-danger">Reported</span>
                      ) : (
                        <span className="badge badge-success">Clean</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {p.isReported && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleDismiss('post', p._id)}
                          >
                            Dismiss
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setConfirmState({ open: true, type: 'post', id: p._id, label: 'this post' })
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {moderation.reportedComments.length > 0 && (
            <div className="card admin-table-wrap">
              <h3 style={{ marginBottom: 12 }}>Reported Comments</h3>
              {moderation.reportedComments.map((c) => (
                <div
                  key={c._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <strong>{c.user?.fullName}:</strong> {c.text}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDismiss('comment', c._id)}>
                      Dismiss
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setConfirmState({ open: true, type: 'comment', id: c._id, label: 'this comment' })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {moderation.reportedReviews.length > 0 && (
            <div className="card admin-table-wrap">
              <h3 style={{ marginBottom: 12 }}>Reported Reviews</h3>
              {moderation.reportedReviews.map((r) => (
                <div
                  key={r._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <strong>{r.user?.fullName}</strong> on <em>{r.book?.title}</em>: {r.comment || r.title}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDismiss('review', r._id)}>
                      Dismiss
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setConfirmState({ open: true, type: 'review', id: r._id, label: 'this review' })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {bookModalOpen && (
        <div className="modal-overlay" onClick={() => setBookModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingBook ? 'Edit Book' : 'Add New Book'}</h3>
              <button type="button" className="icon-btn" onClick={() => setBookModalOpen(false)}>
                <CloseIcon size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveBook} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    className="input"
                    value={bookForm.title}
                    onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Author *</label>
                  <input
                    className="input"
                    value={bookForm.author}
                    onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Genre *</label>
                  <select
                    className="select"
                    value={bookForm.genre}
                    onChange={(e) => setBookForm({ ...bookForm, genre: e.target.value })}
                  >
                    {BOOK_GENRES.filter((g) => g !== 'All').map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input
                    type="number"
                    className="input"
                    value={bookForm.publishedYear}
                    onChange={(e) => setBookForm({ ...bookForm, publishedYear: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Copies</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    value={bookForm.totalCopies}
                    onChange={(e) => setBookForm({ ...bookForm, totalCopies: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">ISBN</label>
                  <input
                    className="input"
                    value={bookForm.isbn}
                    onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pages</label>
                  <input
                    type="number"
                    className="input"
                    value={bookForm.pages}
                    onChange={(e) => setBookForm({ ...bookForm, pages: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={bookForm.description}
                  onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Book Cover Image</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setBookModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingBook}>
                  {savingBook ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title="Confirm Removal"
        message={`Are you sure you want to permanently remove "${confirmState.label}"?`}
        confirmLabel="Remove"
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ open: false, type: '', id: '', label: '' })}
      />
    </div>
  );
}
