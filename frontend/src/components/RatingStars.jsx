import { useState } from 'react';
import { StarIcon } from './Icons';
import './RatingStars.css';

export default function RatingStars({
  value = 0,
  max = 5,
  size = 16,
  interactive = false,
  onChange,
  showValue = false,
}) {
  const [hovered, setHovered] = useState(0);
  const displayValue = hovered || value;

  return (
    <span className="rating-stars" onMouseLeave={() => interactive && setHovered(0)}>
      {Array.from({ length: max }).map((_, idx) => {
        const star = idx + 1;
        const filled = star <= Math.round(displayValue);
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              className={`star-btn is-interactive ${filled ? 'is-filled' : ''}`}
              onMouseEnter={() => setHovered(star)}
              onClick={() => onChange?.(star)}
              aria-label={`Rate ${star} out of ${max} stars`}
            >
              <StarIcon size={size} filled={filled} />
            </button>
          );
        }
        return (
          <span key={star} className={`star-btn ${filled ? 'is-filled' : ''}`}>
            <StarIcon size={size} filled={filled} />
          </span>
        );
      })}
      {showValue && <span className="rating-value">{Number(value || 0).toFixed(1)}</span>}
    </span>
  );
}
