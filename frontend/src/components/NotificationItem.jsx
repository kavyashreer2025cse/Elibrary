import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import { getMediaUrl } from '../services/api';
import { formatTimeAgo } from '../utils/format';
import { HeartIcon, MessageIcon, ThumbsUpIcon, TrashIcon, UsersIcon } from './Icons';
import './NotificationItem.css';

function renderTypeIcon(type) {
  switch (type) {
    case 'like':
      return <HeartIcon size={10} filled />;
    case 'comment':
    case 'reply':
      return <MessageIcon size={10} />;
    case 'follow':
      return <UsersIcon size={10} />;
    case 'upvote':
      return <ThumbsUpIcon size={10} filled />;
    default:
      return <HeartIcon size={10} />;
  }
}

export default function NotificationItem({ notification, onRead, onDelete, compact = false }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (!notification.isRead && onRead) onRead(notification._id);
    if (notification.type === 'follow' && notification.sender?.username) {
      navigate(`/profile/${notification.sender.username}`);
    } else if (notification.book?._id) {
      navigate(`/books/${notification.book._id}`);
    } else {
      navigate('/');
    }
  };

  const thumb = notification.post?.image || notification.book?.coverImage;

  return (
    <div
      className={`notif-item ${!notification.isRead ? 'is-unread' : ''}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="notif-avatar-wrap">
        <Avatar
          src={notification.sender?.avatar}
          name={notification.sender?.fullName}
          size={compact ? 36 : 42}
        />
        <span className={`notif-type-badge notif-type-${notification.type}`}>
          {renderTypeIcon(notification.type)}
        </span>
      </div>

      <div className="notif-content">
        <p className="notif-text">{notification.message}</p>
        <div className="notif-time">{formatTimeAgo(notification.createdAt)}</div>
      </div>

      {thumb && !compact && (
        <img src={getMediaUrl(thumb)} alt="" className="notif-thumb" />
      )}

      {!notification.isRead && <span className="notif-dot" aria-label="Unread" />}

      {onDelete && !compact && (
        <button
          type="button"
          className="icon-btn"
          title="Delete notification"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(notification._id);
          }}
        >
          <TrashIcon size={15} />
        </button>
      )}
    </div>
  );
}
