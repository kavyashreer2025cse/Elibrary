import './SkeletonCard.css';

export function PostSkeleton() {
  return (
    <div className="card skeleton-post">
      <div className="skeleton-row">
        <div className="skeleton-block skeleton-circle" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="skeleton-block" style={{ width: '36%', height: 14 }} />
          <div className="skeleton-block" style={{ width: '22%', height: 11 }} />
        </div>
      </div>
      <div className="skeleton-block" style={{ width: '92%', height: 13 }} />
      <div className="skeleton-block" style={{ width: '68%', height: 13 }} />
      <div className="skeleton-block" style={{ width: '100%', height: 240, borderRadius: 16 }} />
    </div>
  );
}

export function BookSkeleton() {
  return (
    <div className="card skeleton-book">
      <div className="skeleton-block" style={{ width: '100%', aspectRatio: '2/3', borderRadius: 14 }} />
      <div className="skeleton-block" style={{ width: '80%', height: 15 }} />
      <div className="skeleton-block" style={{ width: '55%', height: 12 }} />
    </div>
  );
}
