import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import StarRating from './StarRating';
import SpoilerText from './SpoilerText';

/**
 * ReviewItem
 * - review (expects: id, user{name, id}, rating, progress, body, created_at, likes_count, liked_by_me)
 * - canEdit (boolean)
 */
export default function ReviewItem({ review, canEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [optimisticLikes, setOptimisticLikes] = useState(review.likes_count || 0);
  const [optimisticLiked, setOptimisticLiked] = useState(!!review.liked_by_me);

  const toggleLike = () => {
    // optimistic
    setOptimisticLiked((v) => !v);
    setOptimisticLikes((n) => (optimisticLiked ? Math.max(0, n - 1) : n + 1));

    router.post(`/reviews/${review.id}/like`, {}, { preserveScroll: true, onError: () => {
      // revert if server fails
      setOptimisticLiked(!!review.liked_by_me);
      setOptimisticLikes(review.likes_count || 0);
    }});
  };

  const onDelete = () => {
    if (!confirm('Delete this review?')) return;
    router.delete(`/reviews/${review.id}`, { preserveScroll: true });
  };

  return (
    <div className="border-bottom pb-3 mb-3">
      {!isEditing ? (
        <>
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-3">
              <StarRating value={review.rating || 0} readOnly />
              {review.progress && (
                <span className="badge bg-light text-dark">Progress: {review.progress}</span>
              )}
              <span className="text-muted small">
                by {review?.user?.name || 'User'} • {new Date(review.created_at).toLocaleString()}
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className={`btn btn-sm ${optimisticLiked ? 'btn-success' : 'btn-outline-success'}`}
                onClick={toggleLike}
              >
                <i className="bi bi-hand-thumbs-up"></i> {optimisticLikes}
              </button>

              {canEdit && (
                <>
                  <button className="btn btn-sm btn-outline-primary" onClick={() => setIsEditing(true)}>
                    Edit
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={onDelete}>
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-2">
            <SpoilerText text={review.body} />
          </div>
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
    </div>
  );
}

// Inline import to avoid circular; or import from file top if you prefer
import ReviewForm from './ReviewForm';
