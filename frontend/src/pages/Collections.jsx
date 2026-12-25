import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { COLLECTION_CATEGORIES, getErrorMessage } from '../utils/format';
import BookCard from '../components/BookCard';
import { BookOpenIcon, TrashIcon } from '../components/Icons';
import './Collections.css';

export default function Collections() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    COLLECTION_CATEGORIES.includes(initialTab) ? initialTab : 'Want to Read'
  );
  const [collections, setCollections] = useState({
    'Want to Read': [],
    'Currently Reading': [],
    Completed: [],
    'Favourite Books': [],
  });
  const [loading, setLoading] = useState(true);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/collections');
      setCollections(data.collections || {});
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const handleSelectTab = (cat) => {
    setActiveTab(cat);
    setSearchParams({ tab: cat });
  };

  const handleRemove = async (bookId, category) => {
    try {
      await api.delete('/collections', { data: { bookId, category } });
      setCollections((prev) => ({
        ...prev,
        [category]: (prev[category] || []).filter((item) => item.book._id !== bookId),
      }));
      showToast(`Removed from ${category}.`, 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const activeItems = collections[activeTab] || [];

  return (
    <div className="page-enter">
      <div className="collections-header">
        <div>
          <h1>My Reading Collections</h1>
          <p className="text-secondary">
            Organize books across your personal shelves and unlock achievement badges.
          </p>
        </div>
        <Link to="/explore" className="btn btn-primary">
          <BookOpenIcon size={17} />
          Discover Books
        </Link>
      </div>

      <div className="collections-tabs">
        {COLLECTION_CATEGORIES.map((cat) => {
          const count = (collections[cat] || []).length;
          return (
            <button
              key={cat}
              type="button"
              className={`collection-tab-card ${activeTab === cat ? 'is-active' : ''}`}
              onClick={() => handleSelectTab(cat)}
            >
              <div>
                <strong>{cat}</strong>
                <span>{count === 1 ? '1 book' : `${count} books`}</span>
              </div>
              <span className="collection-count-pill">{count}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="loading-screen">
          <div className="spinner" />
          <p>Loading your shelves...</p>
        </div>
      ) : activeItems.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <BookOpenIcon size={26} />
          </div>
          <h3>{activeTab} is empty</h3>
          <p>Browse our digital library and add books to this reading collection.</p>
          <Link to="/explore" className="btn btn-primary">
            Explore Books
          </Link>
        </div>
      ) : (
        <div className="books-grid">
          {activeItems.map((item) => (
            <div key={item._id} className="collection-item-wrap">
              <button
                type="button"
                className="collection-remove-btn"
                title={`Remove from ${activeTab}`}
                onClick={() => handleRemove(item.book._id, activeTab)}
              >
                <TrashIcon size={14} />
              </button>
              <BookCard book={item.book} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
