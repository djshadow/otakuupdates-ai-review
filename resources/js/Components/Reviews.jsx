import React, { useMemo, useRef, useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';

/* ---------- Star widgets (Bootstrap Icons) ---------- */
function StarInput({ value = 0, onChange, readOnly = false, size = 22 }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="d-inline-flex align-items-center">
      {[1,2,3,4,5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => !readOnly && onChange(n)}
          className="btn btn-link p-0 me-1"
          aria-checked={value === n}
          role="radio"
          title={`${n} star${n>1?'s':''}`}
          style={{fontSize: size, lineHeight: 1, textDecoration: 'none'}}
        >
          <i className={n <= value ? 'bi bi-star-fill text-warning' : 'bi bi-star text-warning'} />
        </button>
      ))}
    </div>
  );
}

/* ---------- Spoiler rendering ---------- */
function Spoiler({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="d-inline-block">
      <button
        type="button"
        className={`btn btn-sm ${open ? 'btn-danger' : 'btn-outline-danger'} me-2`}
        onClick={() => setOpen(o => !o)}
      >
        {open ? 'Hide Spoiler' : 'Show Spoiler'}
      </button>
      {open && <span className="border rounded bg-light px-2 py-1 d-inline-block"><span style={{whiteSpace:'pre-wrap'}}>{children}</span></span>}
    </span>
  );
}
function renderWithSpoilers(text) {
  if (!text) return null;
  const nodes = [];
  const re = /\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(last, m.index);
    if (before) nodes.push(<span key={`t-${last}`} style={{whiteSpace:'pre-wrap'}}>{before}</span>);
    nodes.push(<Spoiler key={`s-${m.index}`}>{m[1]}</Spoiler>);
    last = re.lastIndex;
  }
  const rest = text.slice(last);
  if (rest) nodes.push(<span key={`t-end`} style={{whiteSpace:'pre-wrap'}}>{rest}</span>);
  return <>{nodes}</>;
}

/* ---------- Create form ---------- */
function ReviewForm({ seriesId, seriesName }) {
  const { auth } = usePage().props;
  const { data, setData, post, processing, errors } = useForm({
    series_id: seriesId,
    rating: 0,
    progress: '',
    body: '',
  });
  const taRef = useRef(null);

  if (!auth?.user) {
    return (
      <div className="alert alert-light mb-0">
        Please <Link href="/login">log in</Link> to write a review.
      </div>
    );
  }

  const insertSpoilerTags = () => {
    const ta = taRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? data.body.length;
    const end   = ta.selectionEnd ?? data.body.length;
    const before = data.body.slice(0, start);
    const sel    = data.body.slice(start, end);
    const after  = data.body.slice(end);
    const wrapped = `${before}[spoiler]${sel}[/spoiler]${after}`;
    setData('body', wrapped);
    setTimeout(() => {
      ta.focus();
      const pos = before.length + '[spoiler]'.length + sel.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  const submit = (e) => {
    e.preventDefault();
    post('/reviews', { preserveScroll: true });
  };

  return (
    <form onSubmit={submit} className="card bg-light border-0">
      <div className="card-body">
        {/* Part 1 */}
        <div className="mb-2 fw-semibold">
          Part 1.) Rate {seriesName} <span className="text-muted">(click below to vote)</span>
        </div>
        <StarInput value={data.rating} onChange={(n) => setData('rating', n)} />
        {errors.rating && <div className="text-danger small mt-1">{errors.rating}</div>}

        {/* Part 2 */}
        <div className="mt-3 mb-2 fw-semibold">
          Part 2.) At the time of writing this, what volume/chapter are you currently on? <span className="text-muted">(ex. v10c1)</span>
        </div>
        <input
          type="text"
          className="form-control"
          placeholder="v10c1"
          value={data.progress}
          onChange={(e) => setData('progress', e.target.value)}
        />
        {errors.progress && <div className="text-danger small mt-1">{errors.progress}</div>}

        {/* Part 3 */}
        <div className="d-flex align-items-center mt-3 mb-2">
          <span className="fw-semibold me-2">Part 3.) Write your review:</span>
          <button type="button" onClick={insertSpoilerTags} className="btn btn-sm btn-outline-secondary">
            <i className="bi bi-eye-slash me-1" /> Spoiler
          </button>
        </div>
        <textarea
          ref={taRef}
          className="form-control"
          rows={6}
          value={data.body}
          onChange={(e) => setData('body', e.target.value)}
          placeholder="Share your thoughts. Use [spoiler]hidden text[/spoiler] for spoilers."
          required
        />
        {errors.body && <div className="text-danger small mt-1">{errors.body}</div>}

        <div className="mt-3">
          <button type="submit" className="btn btn-primary" disabled={processing}>
            {processing ? 'Posting…' : 'Post Review'}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ---------- Inline edit row ---------- */
function ReviewEditInline({ review, onCancel }) {
  const { put, delete: destroy, data, setData, processing, errors } = useForm({
    rating: review.rating ?? 0,
    progress: review.progress ?? '',
    body: review.body ?? '',
  });
  const taRef = useRef(null);

  const save = (e) => {
    e.preventDefault();
    put(`/reviews/${review.id}`, { preserveScroll: true, onSuccess: onCancel });
  };

  const insertSpoiler = () => {
    const ta = taRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? data.body.length;
    const end   = ta.selectionEnd ?? data.body.length;
    const before = data.body.slice(0, start);
    const sel    = data.body.slice(start, end);
    const after  = data.body.slice(end);
    const wrapped = `${before}[spoiler]${sel}[/spoiler]${after}`;
    setData('body', wrapped);
    setTimeout(() => {
      ta.focus();
      const pos = before.length + '[spoiler]'.length + sel.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  };

  const doDelete = () => {
    if (!confirm('Delete this review?')) return;
    destroy(`/reviews/${review.id}`, { preserveScroll: true });
  };

  return (
    <form onSubmit={save} className="border rounded p-3 bg-light">
      <div className="mb-2 fw-semibold">Edit your rating</div>
      <StarInput value={data.rating} onChange={(n) => setData('rating', n)} />
      {errors.rating && <div className="text-danger small mt-1">{errors.rating}</div>}

      <div className="mt-3 mb-2 fw-semibold">
        Your current volume/chapter <span className="text-muted">(ex. v10c1)</span>
      </div>
      <input
        type="text"
        className="form-control"
        value={data.progress}
        onChange={(e) => setData('progress', e.target.value)}
        placeholder="v10c1"
      />
      {errors.progress && <div className="text-danger small mt-1">{errors.progress}</div>}

      <div className="d-flex align-items-center mt-3 mb-2">
        <span className="fw-semibold me-2">Edit your review</span>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={insertSpoiler}>
          <i className="bi bi-eye-slash me-1" /> Spoiler
        </button>
      </div>
      <textarea
        ref={taRef}
        className="form-control"
        rows={6}
        value={data.body}
        onChange={(e) => setData('body', e.target.value)}
      />
      {errors.body && <div className="text-danger small mt-1">{errors.body}</div>}

      <div className="mt-3 d-flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={processing}>Save</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-outline-danger ms-auto" onClick={doDelete}>Delete</button>
      </div>
    </form>
  );
}

/* ---------- Review item with like button & count ---------- */
function ReviewItem({ review }) {
  const { auth, sort } = usePage().props;
  const isOwner = auth?.user?.id === review.user_id;
  const [editing, setEditing] = useState(false);

  const { post, processing } = useForm({});
  const toggleLike = () => post(`/reviews/${review.id}/like`, { preserveScroll: true });

  if (editing) {
    return (
      <div className="border-bottom pb-3 mb-3">
        <ReviewEditInline review={review} onCancel={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="border-bottom pb-3 mb-3">
      <div className="d-flex align-items-center justify-content-between">
        <div className="d-flex align-items-center">
          <div className="me-2">
            <StarInput value={review.rating} readOnly size={18} />
          </div>
          <div>
            <strong>{review.user?.name ?? 'User'}</strong>
            <div className="text-muted small">
              {new Date(review.created_at).toLocaleDateString()}
              {review.progress ? <> · <em>at {review.progress}</em></> : null}
              {typeof review.likes_count === 'number' ? <> · {review.likes_count} like{review.likes_count===1?'':'s'}</> : null}
            </div>
          </div>
        </div>
        <div className="text-nowrap small d-flex align-items-center gap-2">
          {auth?.user && (
            <button
              className={`btn btn-sm ${review.liked_by_me ? 'btn-success' : 'btn-outline-success'}`}
              onClick={toggleLike}
              disabled={processing}
              title={review.liked_by_me ? 'Unlike' : 'Like'}
            >
              <i className="bi bi-hand-thumbs-up me-1" />
              {review.liked_by_me ? 'Liked' : 'Like'}
            </button>
          )}
          {isOwner && (
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(true)}>Edit</button>
          )}
        </div>
      </div>
      <div className="mt-2">{renderWithSpoilers(review.body)}</div>
    </div>
  );
}

/* ---------- Main wrapper with sorting ---------- */
export default function Reviews({ series }) {
  const { sort } = usePage().props;
  const reviews = series?.reviews ?? [];

  const sortButtons = (
    <div className="mb-3">
      <div className="btn-group" role="group" aria-label="Sort reviews">
        <Link href={`?sort=date`} preserveScroll className={`btn btn-sm ${sort==='likes' ? 'btn-outline-secondary' : 'btn-secondary'}`}>Newest</Link>
        <Link href={`?sort=likes`} preserveScroll className={`btn btn-sm ${sort==='likes' ? 'btn-secondary' : 'btn-outline-secondary'}`}>Most Liked</Link>
      </div>
    </div>
  );

  return (
    <div className="card shadow mb-4">
      <div className="card-header bg-transparent border-bottom d-flex align-items-center justify-content-between">
        <h4 className="mb-0">Reviews</h4>
        {sortButtons}
      </div>
      <div className="card-body">
        {reviews.length === 0 ? (
          <p className="text-muted">No reviews yet. Be the first to write one!</p>
        ) : (
          reviews.map(r => <ReviewItem key={r.id} review={r} />)
        )}
        <div className="mt-4">
          <ReviewForm seriesId={series.id} seriesName={series.series_name || series.title} />
        </div>
      </div>
    </div>
  );
}
