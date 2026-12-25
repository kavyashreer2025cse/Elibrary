import { Link } from 'react-router-dom';
import { getMediaUrl } from '../services/api';
import { StarIcon } from './Icons';
import './BookCard.css';

export default function BookCard({ book }) {
  const coverUrl = getMediaUrl(book.coverImage);
  const available = book.availableCopies > 0;

  return (
    <Link to={`/books/${book._id}`} className="card book-card">
      <div className="book-card-cover">
        {coverUrl ? (
          <img src={coverUrl} alt={book.title} loading="lazy" />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
              color: '#fff',
              fontFamily: 'var(--font-serif)',
              textAlign: 'center',
              fontSize: '1.1rem',
            }}
          >
            {book.title}
          </div>
        )}
        <span className="book-card-rating">
          <StarIcon size={12} filled />
          {Number(book.averageRating || 0).toFixed(1)}
        </span>
        <span className={`book-card-availability ${!available ? 'is-out' : ''}`}>
          {available ? `${book.availableCopies} available` : 'Waitlist'}
        </span>
      </div>

      <div className="book-card-body">
        <span className="book-card-genre">{book.genre}</span>
        <h4 className="book-card-title">{book.title}</h4>
        <p className="book-card-author">{book.author}</p>
        <div className="book-card-meta">
          <span>{book.reviewsCount || 0} reviews</span>
          <span>{book.borrowCount || 0} borrows</span>
        </div>
      </div>
    </Link>
  );
}
