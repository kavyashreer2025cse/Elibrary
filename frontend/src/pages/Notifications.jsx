import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import NotificationItem from '../components/NotificationItem';
import { BellIcon, CheckIcon } from '../components/Icons';
import './Notifications.css';

export default function Notifications() {
  const { setUnreadCount } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRead = async (id) => {
    try {
      const { data } = await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    }
  };

  const handleReadAll = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(data.unreadCount);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const unread = notifications.filter((n) => !n.isRead);

  return (
    <div className="page-enter" style={{ maxWidth: 720, margin: '0 auto' }}>
      <div className="notifications-header">
        <div>
          <h1>Activity & Alerts</h1>
          <p className="text-secondary">
            {unread.length > 0 ? `${unread.length} unread notification(s)` : 'You are all caught up!'}
          </p>
        </div>
        {unread.length > 0 && (
          <button type="button" className="btn btn-soft btn-sm" onClick={handleReadAll}>
            <CheckIcon size={15} />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-screen">
          <div className="spinner" />
          <p>Loading activity...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <BellIcon size={26} />
          </div>
          <h3>No notifications yet</h3>
          <p>When readers like your posts, comment, reply, upvote reviews, or follow you, you’ll see it here.</p>
        </div>
      ) : (
        <div className="card notifications-card">
          {notifications.map((n) => (
            <NotificationItem
              key={n._id}
              notification={n}
              onRead={handleRead}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
