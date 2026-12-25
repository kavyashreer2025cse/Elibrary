import { useState } from 'react';
import { getMediaUrl } from '../services/api';
import { getInitials } from '../utils/format';

export default function Avatar({ src, name = '', size = 40, className = '', ring = false }) {
  const [imgError, setImgError] = useState(false);
  const url = getMediaUrl(src);

  const style = {
    width: size,
    height: size,
    minWidth: size,
    borderRadius: '50%',
    overflow: 'hidden',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: Math.max(11, Math.round(size * 0.36)),
    color: '#ffffff',
    background: 'linear-gradient(135deg, #0f2544 0%, #2563eb 100%)',
    border: ring ? '3px solid var(--bg-surface)' : '1px solid var(--border-subtle)',
    boxShadow: ring ? '0 4px 14px rgba(15,27,45,0.16)' : 'none',
    flexShrink: 0,
  };

  if (url && !imgError) {
    return (
      <span style={style} className={className}>
        <img
          src={url}
          alt={name || 'Reader'}
          onError={() => setImgError(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </span>
    );
  }

  return (
    <span style={style} className={className} aria-label={name || 'Reader'}>
      {getInitials(name)}
    </span>
  );
}
