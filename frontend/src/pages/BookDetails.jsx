import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { COLLECTION_CATEGORIES, formatDate, formatTimeAgo, getErrorMessage } from '../utils/format';
import Avatar from '../components/Avatar';
import RatingStars from '../components/RatingStars';
import PostCard from '../components/PostCard';
import ConfirmModal from '../components/ConfirmModal';
import {
  BookOpenIcon,
  CheckIcon,
  HeartIcon,
  SendIcon,
  ThumbsUpIcon,
  TrashIcon,
} from '../components/Icons';
import './BookDetails.css';

export default function BookDetails() {
  const { id } = useParams();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [book, setBook] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [isBorrowed, setIsBorrowed] = useState(false);
  const [userCollections, setUserCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyBorrow, setBusyBorrow] = useState(false);

  // Review form state
  const [myRating, setMyRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  const loadBook = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/books/${id}`);
      setBook(data.book);
      setReviews(data.reviews || []);
      setRelatedPosts(data.relatedPosts || []);
      setIsBorrowed(Boolean(data.isBorrowed));
      setUserCollections(data.userCollections || []);

      if (user) {
        const mine = (data.reviews || []).find((r) => r.user?._id === user._id);
        if (mine) {
          setMyRating(mine.rating);
          setReviewTitle(mine.title || '');
          setReviewComment(mine.comment || '');
        }
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Book not found.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, user, showToast]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  const handleBorrowToggle = async () => {
    if (!isAuthenticated) {
      showToast('Please log in to borrow books.', 'warning');
      return;
    }
    setBusyBorrow(true);
    try {
      if (isBorrowed) {
        const { data } = await api.post(`/books/${id}/return`);
        setIsBorrowed(false);
        setBook((prev) => ({ ...prev, availableCopies: data.availableCopies }));
        setUserCollections((prev) =>
          [...new Set([...prev.filter((c) => c !== 'Currently Reading'), 'Completed'])]
        );
        showToast(data.message, 'success');
      } else {
        const { data } = await api.post(`/books/${id}/borrow`);
        setIsBorrowed(true);
        setBook((prev) => ({
          ...prev,
          availableCopies: data.availableCopies,
          borrowCount: (prev.borrowCount || 0) + 1,
        }));
        setUserCollections((prev) => [...new Set([...prev, 'Currently Reading'])]);
        showToast(data.message, 'success');
      }
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusyBorrow(false);
    }
  };

  const handleShelfToggle = async (category) => {
    if (!isAuthenticated) {
      showToast('Please log in to save books to your shelves.', 'warning');
      return;
    }
    const exists = userCollections.includes(category);
    try {
      if (exists) {
        await api.delete('/collections', { data: { bookId: id, category } });
        setUserCollections((prev) => prev.filter((c) => c !== category));
        showToast(`Removed from ${category}.`, 'info');
      } else {
        const { data } = await api.post('/collections', { bookId: id, category });
        setUserCollections((prev) => [...prev, category]);
        showToast(data.message, 'success');
      }
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to rate and review books.', 'warning');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/reviews/book/${id}`, {
        rating: myRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setReviews((prev) => {
        const exists = prev.some((r) => r._id === data.review._id);
        return exists
          ? prev.map((r) => (r._id === data.review._id ? data.review : r))
          : [data.review, ...prev];
      });
      setBook((prev) => ({ ...prev, ...data.bookStats }));
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleUpvoteReview = async (reviewId) => {
    if (!isAuthenticated) {
      showToast('Log in to mark reviews as helpful.', 'warning');
      return;
    }
    try {
      const { data } = await api.post(`/reviews/${reviewId}/upvote`);
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? { ...r, upvotes: data.upvotes } : r))
      );
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleDeleteReview = async () => {
    try {
      const { data } = await api.delete(`/reviews/${deleteReviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== deleteReviewId));
      setBook((prev) => ({ ...prev, ...data.bookStats }));
      setDeleteReviewId(null);
      showToast('Review deleted.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      showToast('Book link copied!', 'success');
    } catch {
      showToast('Unable to copy link.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Opening book details...</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="card empty-state">
        <h3>Book not found</h3>
        <Link to="/explore" className="btn btn-primary">
          Back to Explore
        </Link>
      </div>
    );
  }

  const isFavourite = userCollections.includes('Favourite Books');
  const existingMine = user && reviews.some((r) => r.user?._id === user._id);

  return (
    <div className="page-enter">
      {/* Book Hero Card */}
      <section className="card book-details-hero">
        <div className="book-cover-large">
          {book.coverImage && <img src={getMediaUrl(book.coverImage)} alt={book.title} />}
        </div>

        <div className="book-info-col">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-brand">{book.genre}</span>
            <span className={`badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}`}>
              {book.availableCopies > 0
                ? `${book.availableCopies} of ${book.totalCopies} available`
                : 'Currently unavailable'}
            </span>
          </div>

          <h1>{book.title}</h1>
          <p className="book-author-line">by {book.author}</p>

          <div className="book-rating-summary">
            <RatingStars value={book.averageRating} size={20} showValue />
            <span className="text-muted" style={{ fontSize: '0.88rem' }}>
              ({book.reviewsCount || 0} reviews · {book.borrowCount || 0} borrows)
            </span>
          </div>

          <p className="book-description">{book.description}</p>

          <div className="book-meta-grid">
            <div className="book-meta-tile">
              <span>ISBN</span>
              <strong>{book.isbn || 'N/A'}</strong>
            </div>
            <div className="book-meta-tile">
              <span>Published</span>
              <strong>{book.publishedYear || '—'}</strong>
            </div>
            <div className="book-meta-tile">
              <span>Pages</span>
              <strong>{book.pages || '—'}</strong>
            </div>
            <div className="book-meta-tile">
              <span>Added</span>
              <strong>{formatDate(book.createdAt)}</strong>
            </div>
          </div>

          <div className="book-actions-row">
            <button
              type="button"
              className={`btn ${isBorrowed ? 'btn-secondary' : 'btn-primary'}`}
              onClick={handleBorrowToggle}
              disabled={busyBorrow || (!isBorrowed && book.availableCopies <= 0)}
            >
              <BookOpenIcon size={17} />
              {busyBorrow
                ? 'Updating...'
                : isBorrowed
                ? 'Return Book (Mark Read)'
                : book.availableCopies > 0
                ? 'Borrow Book'
                : 'Unavailable'}
            </button>

            <button
              type="button"
              className={`btn ${isFavourite ? 'btn-danger' : 'btn-secondary'}`}
              onClick={() => handleShelfToggle('Favourite Books')}
            >
              <HeartIcon size={17} filled={isFavourite} />
              {isFavourite ? 'Favourited' : 'Add to Favourites'}
            </button>

            <button type="button" className="btn btn-secondary" onClick={handleShare}>
              <SendIcon size={16} />
              Share
            </button>
          </div>

          <div style={{ marginTop: 6 }}>
            <div className="form-label" style={{ marginBottom: 8 }}>
              Save to Reading Collection
            </div>
            <div className="shelf-selector">
              {COLLECTION_CATEGORIES.map((cat) => {
                const active = userCollections.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`shelf-pill ${active ? 'is-active' : ''}`}
                    onClick={() => handleShelfToggle(cat)}
                  >
                    {active && <CheckIcon size={13} />} {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Reviews + Related Community Posts */}
      <div className="book-details-layout">
        <section>
          <h2 className="section-title" style={{ marginBottom: 14 }}>
            Ratings & Reviews ({reviews.length})
          </h2>

          <form className="card review-form-card" onSubmit={handleSubmitReview}>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: 10 }}>
              {existingMine ? 'Update Your Rating & Review' : 'Rate & Review This Book'}
            </h3>
            <div style={{ marginBottom: 12 }}>
              <RatingStars value={myRating} size={26} interactive onChange={setMyRating} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                type="text"
                className="input"
                placeholder="Short review headline (optional)"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
              />
              <textarea
                className="textarea"
                placeholder="What stood out to you about the writing, plot, or ideas?"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={3}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview
                    ? 'Saving...'
                    : existingMine
                    ? 'Update Review'
                    : 'Publish Review'}
                </button>
              </div>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {reviews.length === 0 ? (
              <div className="card empty-state">
                <h3>No reviews yet</h3>
                <p>Share the first rating and review to help other readers discover this book!</p>
              </div>
            ) : (
              reviews.map((rev) => {
                const upvoted = Boolean(
                  user && (rev.upvotes || []).some((u) => (u?._id || u) === user._id)
                );
                const canDelete = Boolean(user && (rev.user?._id === user._id || isAdmin));
                return (
                  <article key={rev._id} className="card review-card">
                    <div className="review-header">
                      <Link
                        to={`/profile/${rev.user?.username || ''}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                      >
                        <Avatar src={rev.user?.avatar} name={rev.user?.fullName} size={38} />
                        <div>
                          <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                            {rev.user?.fullName}
                          </strong>
                          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {formatTimeAgo(rev.createdAt)}
                          </span>
                        </div>
                      </Link>
                      <RatingStars value={rev.rating} size={15} />
                    </div>

                    {rev.title && <h4 style={{ fontSize: '0.98rem', fontWeight: 700 }}>{rev.title}</h4>}
                    {rev.comment && (
                      <p style={{ fontSize: '0.91rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        {rev.comment}
                      </p>
                    )}

                    <div className="review-footer">
                      <button
                        type="button"
                        className={`btn btn-sm ${upvoted ? 'btn-soft' : 'btn-ghost'}`}
                        onClick={() => handleUpvoteReview(rev._id)}
                      >
                        <ThumbsUpIcon size={14} filled={upvoted} />
                        Helpful ({rev.upvotes?.length || 0})
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          style={{ color: 'var(--accent-rose)' }}
                          onClick={() => setDeleteReviewId(rev._id)}
                        >
                          <TrashIcon size={14} />
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section>
          <h2 className="section-title" style={{ marginBottom: 14 }}>
            Community Posts ({relatedPosts.length})
          </h2>
          {relatedPosts.length === 0 ? (
            <div className="card empty-state">
              <p>No community posts tag this book yet. Share your thoughts on the Home Feed!</p>
              <Link to="/" className="btn btn-secondary btn-sm">
                Go to Home Feed
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {relatedPosts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onUpdated={(u) =>
                    setRelatedPosts((prev) => prev.map((p) => (p._id === u._id ? u : p)))
                  }
                  onDeleted={(delId) =>
                    setRelatedPosts((prev) => prev.filter((p) => p._id !== delId))
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteReviewId)}
        title="Delete review?"
        message="This will remove your rating and recalculate the book’s average score."
        confirmLabel="Delete Review"
        onConfirm={handleDeleteReview}
        onCancel={() => setDeleteReviewId(null)}
      />
    </div>
  );
}
