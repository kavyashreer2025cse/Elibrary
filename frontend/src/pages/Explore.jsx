import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BOOK_GENRES, getErrorMessage } from '../utils/format';
import BookCard from '../components/BookCard';
import PostCard from '../components/PostCard';
import Avatar from '../components/Avatar';
import { BookSkeleton } from '../components/SkeletonCard';
import { BookOpenIcon, SearchIcon, SparklesIcon } from '../components/Icons';
import './Explore.css';

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const initialQ = searchParams.get('q') || '';
  const initialTab = searchParams.get('tab') || 'books';

  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState(initialQ);
  const [genre, setGenre] = useState('All');
  const [sort, setSort] = useState('popular');

  const [books, setBooks] = useState([]);
  const [exploreData, setExploreData] = useState({
    trending: [],
    highestRated: [],
    recentlyAdded: [],
    totalBooks: 0,
    genres: [],
  });
  const [popularPosts, setPopularPosts] = useState([]);
  const [readers, setReaders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadExploreOverview = useCallback(async () => {
    try {
      const [expRes, postsRes, usersRes] = await Promise.all([
        api.get('/books/explore'),
        api.get('/posts?sort=popular&limit=6'),
        api.get('/users?limit=12'),
      ]);
      setExploreData(expRes.data);
      setPopularPosts(postsRes.data.posts || []);
      setReaders(usersRes.data.users || []);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadBooks = useCallback(async (searchQ, selectedGenre, selectedSort) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQ.trim()) params.set('q', searchQ.trim());
      if (selectedGenre && selectedGenre !== 'All') params.set('genre', selectedGenre);
      params.set('sort', selectedSort);
      params.set('limit', '24');
      const { data } = await api.get(`/books?${params.toString()}`);
      setBooks(data.books || []);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadExploreOverview();
  }, [loadExploreOverview]);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    setQuery(qParam);
    loadBooks(qParam, genre, sort);
  }, [searchParams, genre, sort, loadBooks]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set('q', query.trim());
    else next.delete('q');
    setSearchParams(next);
    setTab('books');
  };

  const handleFollowToggle = async (target) => {
    if (!isAuthenticated) {
      showToast('Log in to follow readers.', 'warning');
      return;
    }
    try {
      const { data } = await api.post(`/follows/${target._id}`);
      setReaders((prev) =>
        prev.map((u) =>
          u._id === target._id
            ? { ...u, isFollowing: data.isFollowing, followersCount: data.followersCount }
            : u
        )
      );
      showToast(data.message, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  return (
    <div className="page-enter">
      {/* Editorial Hero Banner */}
      <section className="explore-hero">
        <div className="explore-hero-content">
          <span className="explore-hero-eyebrow">
            <SparklesIcon size={13} />
            Curated Digital Library
          </span>
          <h1>Discover Your Next Unforgettable Read.</h1>
          <p>
            Search across trending fiction, timeless classics, deep non-fiction, and the vibrant book lovers reviewing them.
          </p>
          <form className="explore-search-bar" onSubmit={handleSearchSubmit}>
            <SearchIcon size={17} />
            <input
              type="search"
              placeholder="Search by title, author, or genre..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm btn-pill">
              Search
            </button>
          </form>
        </div>

        <div className="explore-stats-grid">
          <div className="explore-stat-card">
            <strong>{exploreData.totalBooks || books.length}</strong>
            <span>Curated Books</span>
          </div>
          <div className="explore-stat-card">
            <strong>{readers.length}+</strong>
            <span>Active Readers</span>
          </div>
          <div className="explore-stat-card">
            <strong>{exploreData.genres?.length || 8}</strong>
            <span>Literary Genres</span>
          </div>
          <div className="explore-stat-card">
            <strong>{popularPosts.length}</strong>
            <span>Hot Book Notes</span>
          </div>
        </div>
      </section>

      {/* Primary Tabs */}
      <div className="explore-tabs">
        {[
          { id: 'books', label: 'All Books' },
          { id: 'curated', label: 'Trending & Top Rated' },
          { id: 'posts', label: 'Most Liked Posts' },
          { id: 'readers', label: 'Popular Readers' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sort-pill ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'books' && (
        <>
          <div className="explore-controls">
            <div className="genre-chips">
              {BOOK_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`genre-chip ${genre === g ? 'is-active' : ''}`}
                  onClick={() => setGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>

            <select
              className="select"
              style={{ width: 170 }}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort books"
            >
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Recently Added</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>

          {loading ? (
            <div className="books-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <BookSkeleton key={i} />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon">
                <BookOpenIcon size={26} />
              </div>
              <h3>No books matched your search</h3>
              <p>Try clearing the genre filter or searching a different title or author.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setGenre('All');
                  setQuery('');
                  setSearchParams({});
                }}
              >
                Show All Books
              </button>
            </div>
          ) : (
            <div className="books-grid">
              {books.map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'curated' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
          <section>
            <div className="section-header">
              <h2 className="section-title">Trending Books</h2>
            </div>
            <div className="books-grid">
              {exploreData.trending.slice(0, 4).map((b) => (
                <BookCard key={b._id} book={b} />
              ))}
            </div>
          </section>

          <section>
            <div className="section-header">
              <h2 className="section-title">Highest-Rated Reads</h2>
            </div>
            <div className="books-grid">
              {exploreData.highestRated.slice(0, 4).map((b) => (
                <BookCard key={b._id} book={b} />
              ))}
            </div>
          </section>

          <section>
            <div className="section-header">
              <h2 className="section-title">Recently Added</h2>
            </div>
            <div className="books-grid">
              {exploreData.recentlyAdded.slice(0, 4).map((b) => (
                <BookCard key={b._id} book={b} />
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'posts' && (
        <div className="explore-posts-grid">
          {popularPosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onUpdated={(updated) =>
                setPopularPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
              }
              onDeleted={(id) => setPopularPosts((prev) => prev.filter((p) => p._id !== id))}
            />
          ))}
        </div>
      )}

      {tab === 'readers' && (
        <div className="readers-grid">
          {readers.map((reader) => (
            <div key={reader._id} className="card card-hover reader-card">
              <Link to={`/profile/${reader.username}`}>
                <Avatar src={reader.avatar} name={reader.fullName} size={68} ring />
              </Link>
              <div>
                <Link to={`/profile/${reader.username}`} style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                  {reader.fullName}
                </Link>
                <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                  @{reader.username}
                </div>
              </div>
              <span className="badge badge-brand">{reader.favouriteGenre}</span>
              <p className="reader-card-bio">{reader.bio || 'Avid reader on Social eLibrary.'}</p>
              <div style={{ display: 'flex', gap: 18, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span><strong>{reader.followersCount || 0}</strong> followers</span>
                <span><strong>{reader.postsCount || 0}</strong> posts</span>
              </div>
              {user?._id !== reader._id && (
                <button
                  type="button"
                  className={`btn btn-sm btn-block ${reader.isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => handleFollowToggle(reader)}
                >
                  {reader.isFollowing ? 'Following' : 'Follow Reader'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
