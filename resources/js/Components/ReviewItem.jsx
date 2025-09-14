import React, { useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import DOMPurify from 'dompurify';
import StarRating from './StarRating';
import ReviewForm from './ReviewForm';

/** Convert [spoiler]...[/spoiler] into a NU-style <details> block */
function applySpoilers(html) {
  return String(html || '').replace(
    /\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi,
    (_m, inner) => `
      <details class="ok-spoiler">
        <summary class="ok-spoiler-summary">
          <span class="ok-marker" aria-hidden="true"></span>
          <span class="ok-label">Spoiler</span>
        </summary>
        <div class="ok-spoiler-body">${inner}</div>
        <div class="ok-collapse">
          <button type="button" class="ok-collapse-btn">[collapse]</button>
        </div>
      </details>
    `
  );
}

export default function ReviewItem({ review, canEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [optimisticLikes, setOptimisticLikes] = useState(review.likes_count || 0);
  const [optimisticLiked, setOptimisticLiked] = useState(!!review.liked_by_me);

  const bodyRef = useRef(null);

  /** Robust handler so [collapse] always closes the nearest <details> */
  const handleBodyClick = (e) => {
    // Was: '.nu-collapse-link'
    const btn = e.target.closest('.ok-collapse-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      const details = btn.closest('details.ok-spoiler');
      if (details) details.open = false;
      return;
    }
  };

  const toggleLike = () => {
    const next = !optimisticLiked;
    setOptimisticLiked(next);
    setOptimisticLikes((n) => (next ? n + 1 : Math.max(0, n - 1)));

    router.post(`/reviews/${review.id}/like`, {}, {
      preserveScroll: true,
      onError: () => {
        setOptimisticLiked(!!review.liked_by_me);
        setOptimisticLikes(review.likes_count || 0);
      },
    });
  };

  const onDelete = () => {
    if (!confirm('Delete this review?')) return;
    router.delete(`/reviews/${review.id}`, { preserveScroll: true });
  };

  // Render TinyMCE HTML safely, then apply spoilers
  const html = review.body || '';
  const withSpoilers = applySpoilers(html);
  const safeHtml = DOMPurify.sanitize(withSpoilers, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ['details', 'summary'],
    ADD_ATTR: ['open', 'class', 'aria-hidden'],
  });

  return (
    <article className="review-card">
      {!isEditing ? (
        <>
          <header className="review-meta">
            <div className="review-meta-left">
              <StarRating value={review.rating || 0} readOnly />
              {review.progress && (
                <span className="badge bg-light text-dark ms-2">Status: {review.progress}</span>
              )}
              <span className="text-muted small ms-2">
                by {review?.user?.name || 'User'} • {new Date(review.created_at).toLocaleString()}
              </span>
            </div>

            <div className="review-actions">
              <button
                type="button"
                className={`btn btn-xs ${optimisticLiked ? 'btn-success' : 'btn-outline-success'}`}
                onClick={toggleLike}
                title="Like"
              >
                <i className="bi bi-hand-thumbs-up"></i>
                <span className="ms-1">{optimisticLikes}</span>
              </button>

              {canEdit && (
                <>
                  <button
                    className="btn btn-xs btn-outline-primary"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit
                  </button>
                  <button className="btn btn-xs btn-outline-danger" onClick={onDelete}>
                    Delete
                  </button>
                </>
              )}
            </div>
          </header>

          {/* TinyMCE HTML + spoilers */}
          <div
            ref={bodyRef}
            onClick={handleBodyClick}
            className="review-body"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        </>
      ) : (
        <ReviewForm
          seriesId={review.series_id}
          review={{
            id: review.id,
            rating: review.rating,
            progress: review.progress || '',
            body: review.body || '',
          }}
          onCancel={() => setIsEditing(false)}
        />
      )}
    </article>
  );
}
