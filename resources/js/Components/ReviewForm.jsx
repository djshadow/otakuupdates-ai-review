import React, { useRef } from 'react';
import { useForm } from '@inertiajs/react';
import StarRating from './StarRating';

/**
 * ReviewForm
 * - seriesId (required)
 * - review?  (when provided => edit mode)
 * - onCancel? (for edit mode)
 */
export default function ReviewForm({ seriesId, review = null, onCancel }) {
  const isEdit = !!review;

  const { data, setData, post, put, processing, errors, reset } = useForm({
    series_id: seriesId,
    rating: review?.rating ?? 0,
    progress: review?.progress ?? '',
    body: review?.body ?? '',
  });

  const bodyRef = useRef(null);

  const insertSpoiler = () => {
    const ta = bodyRef.current;
    if (!ta) return;

    const start = ta.selectionStart ?? data.body.length;
    const end = ta.selectionEnd ?? data.body.length;

    const before = data.body.slice(0, start);
    const selected = data.body.slice(start, end);
    const after = data.body.slice(end);

    const wrapped = `[spoiler]${selected || 'Spoiler here'}[/spoiler]`;
    const next = before + wrapped + after;

    setData('body', next);

    // restore cursor position roughly after inserted text
    setTimeout(() => {
      ta.focus();
      const pos = before.length + wrapped.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (isEdit) {
      put(`/reviews/${review.id}`, {
        preserveScroll: true,
        onSuccess: () => onCancel && onCancel(),
      });
    } else {
      post('/reviews', {
        preserveScroll: true,
        onSuccess: () => reset('rating', 'progress', 'body'),
      });
    }
  };

  return (
    <form onSubmit={onSubmit} className="border rounded p-3">
      <div className="mb-2">
        <label className="form-label fw-semibold">Rate {isEdit ? 'your review' : 'this title'}</label>
        <StarRating
          value={data.rating}
          onChange={(n) => setData('rating', n)}
          size="lg"
        />
        {errors.rating && <div className="text-danger small">{errors.rating}</div>}
      </div>

      <div className="mb-2">
        <label className="form-label">
          At the time of writing this, what volume/chapter are you currently on? <span className="text-muted">(ex. v10c1)</span>
        </label>
        <input
          type="text"
          className="form-control"
          placeholder="e.g. v10c1"
          value={data.progress}
          onChange={(e) => setData('progress', e.target.value)}
        />
        {errors.progress && <div className="text-danger small">{errors.progress}</div>}
      </div>

      <div className="mb-2">
        <div className="d-flex justify-content-between align-items-center">
          <label className="form-label mb-0">Your review</label>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={insertSpoiler}>
            Insert Spoiler
          </button>
        </div>
        <textarea
          ref={bodyRef}
          className="form-control"
          rows={5}
          value={data.body}
          onChange={(e) => setData('body', e.target.value)}
          placeholder="Share your thoughts. You can wrap any text with [spoiler]...[/spoiler]."
        />
        {errors.body && <div className="text-danger small">{errors.body}</div>}
      </div>

      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={processing}>
          {isEdit ? 'Save changes' : 'Post review'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
