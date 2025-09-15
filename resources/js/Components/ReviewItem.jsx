import React, { useRef, useState, useEffect } from 'react';
import { router, Link } from '@inertiajs/react';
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

export default function ReviewItem({ review, canEdit = false, canModerate = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [optimisticLikes, setOptimisticLikes] = useState(review.likes_count || 0);
  const [optimisticLiked, setOptimisticLiked] = useState(!!review.liked_by_me);

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [showReports, setShowReports] = useState(false);

  const bodyRef = useRef(null);

  /** Listen for global "ok-edit-review" to open this review in edit mode */
  useEffect(() => {
    const handler = (e) => {
      if (e?.detail?.id === review.id) {
        setIsEditing(true);
        // Smooth-scroll into view
        const el = document.getElementById(`review-${review.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    window.addEventListener('ok-edit-review', handler);
    return () => window.removeEventListener('ok-edit-review', handler);
  }, [review.id]);

  /** Keep [collapse] purely client-side, no hash links */
  const handleBodyClick = (e) => {
    const btn = e.target.closest('.ok-collapse-btn');
    if (btn) {
      e.preventDefault();
      e.stopPropagation();
      const details = btn.closest('details.ok-spoiler');
      if (details) details.open = false;
    }
  };

  const toggleLike = () => {
    const next = !optimisticLiked;
    setOptimisticLiked(next);
    setOptimisticLikes(n => (next ? n + 1 : Math.max(0, n - 1)));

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

  const hideReview = () => {
    router.post(`/reviews/${review.id}/hide`, {}, { preserveScroll: true });
  };

  const unhideReview = () => {
    router.post(`/reviews/${review.id}/unhide`, {}, { preserveScroll: true });
  };

  const submitReport = (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    router.post(
      `/reviews/${review.id}/report`,
      { reason: reportReason },
      {
        preserveScroll: true,
        onSuccess: () => {
          setShowReportForm(false);
          setReportReason('');
        },
      }
    );
  };

  // Render the review body HTML safely and apply spoiler styling
  const rawHtml = review.body || '';
  const withSpoilers = applySpoilers(rawHtml);
  const safeHtml = DOMPurify.sanitize(withSpoilers, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ['details', 'summary', 'button', 'span'],
    ADD_ATTR: ['open', 'class', 'aria-hidden', 'type'],
  });

  const reportsCount = typeof review.reports_count === 'number'
    ? review.reports_count
    : Array.isArray(review.reports)
      ? review.reports.length
      : 0;
  const isHidden = !!review.hidden;

  return (
    <article className="review-card border-bottom pb-3 mb-3" id={`review-${review.id}`}>
      {!isEditing ? (
        <>
          {/* Review header with avatar, user info, and actions */}
          <header className="review-meta d-flex align-items-start justify-content-between">
            {/* Left side: Avatar and user info */}
            <div className="d-flex align-items-start">
              {/* User avatar */}
              <div className="flex-shrink-0 me-3">
                {review.user?.avatar ? (
                  <img 
                    src={review.user.avatar} 
                    alt={review.user.name || 'User'} 
                    className="rounded-circle" 
                    style={{ width: '50px', height: '50px', objectFit: 'cover' }} 
                  />
                ) : (
                  <div 
                    className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center" 
                    style={{ width: '50px', height: '50px' }}
                  >
                    <span className="fw-bold">
                      {(review.user?.name || 'U').slice(0, 1).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>

              {/* User name, rating, and link to other reviews */}
              <div>
                <div className="d-flex align-items-center flex-wrap gap-2">
                  <strong>{review.user?.name || 'User'}</strong>
                  <div className="d-flex align-items-center">
                    <StarRating value={review.rating || 0} readOnly size="sm" />
                    <span className="ms-1">{review.rating ?? 0}/5</span>
                  </div>
                  {review.user?.id && (
                    <Link href={route('users.show', review.user.id)} className="text-decoration-none">
                      Other reviews by this user
                    </Link>
                  )}
                </div>
                <div className="text-muted small">
                  {review.progress && <span>Status: {review.progress}</span>}
                  {review.progress && <span className="mx-1">•</span>}
                  {canModerate && isHidden && <span className="badge bg-warning text-dark">Hidden</span>}
                  {canModerate && isHidden && <span className="mx-1">•</span>}
                  <span>{new Date(review.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Right side: Action buttons (like, report, edit, etc.) */}
            <div className="review-actions d-flex align-items-center gap-2 text-nowrap">
              <button
                type="button"
                className={`btn btn-sm ${optimisticLiked ? 'btn-success' : 'btn-outline-success'}`}
                onClick={toggleLike}
                title="Like"
              >
                <i className="bi bi-hand-thumbs-up" />
                <span className="ms-1">{optimisticLikes}</span>
              </button>
              {/* Report button (for regular users) */}
              {!canEdit && !canModerate && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => setShowReportForm(v => !v)}
                  title="Report this review"
                >
                  <i className="bi bi-flag" /> Report
                </button>
              )}
              {/* Owner controls */}
              {canEdit && !canModerate && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-danger" 
                    onClick={onDelete}
                  >
                    Delete
                  </button>
                </>
              )}
              {/* Moderator controls */}
              {canModerate && (
                <>
                  {!isHidden ? (
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline-danger" 
                      onClick={hideReview}
                    >
                      <i className="bi bi-eye-slash" /> Hide
                    </button>
                  ) : (
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline-secondary" 
                      onClick={unhideReview}
                    >
                      <i className="bi bi-eye" /> Unhide
                    </button>
                  )}
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-danger" 
                    onClick={onDelete}
                  >
                    <i className="bi bi-trash" /> Delete
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => setShowReports(v => !v)}
                  >
                    Reports ({reportsCount})
                  </button>
                </>
              )}
            </div>
          </header>

          {/* Review body text (with spoilers handled) */}
          <div
            ref={bodyRef}
            onClick={handleBodyClick}
            className="review-body mt-2"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          {/* Report form (visible to regular users when reporting) */}
          {showReportForm && !canModerate && (
            <form onSubmit={submitReport} className="mt-2">
              <div className="mb-2">
                <label className="form-label small">Reason for reporting</label>
                <textarea
                  className="form-control form-control-sm"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  rows={2}
                  required
                />
              </div>
              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-danger btn-sm">Submit Report</button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => { 
                    setShowReportForm(false); 
                    setReportReason(''); 
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Reports detail (visible to moderators) */}
          {showReports && canModerate && Array.isArray(review.reports) && review.reports.length > 0 && (
            <div className="mt-3 p-2 bg-light border rounded">
              <strong className="d-block mb-1">Reports</strong>
              <ul className="mb-0 ps-3 small">
                {review.reports.map(rep => (
                  <li key={rep.id}>
                    <span className="fw-semibold">{rep.user?.name || 'User'}:</span> {rep.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        /* Edit mode: reuse ReviewForm for editing */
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
