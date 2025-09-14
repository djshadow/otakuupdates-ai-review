// resources/js/Components/ReviewForm.jsx
import React, { useRef } from 'react';
import { useForm } from '@inertiajs/react';
import StarRating from './StarRating';
import { Editor } from '@tinymce/tinymce-react';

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
    body: review?.body ?? '',      // body can be empty (rating-only)
  });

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

  const spoilerIconUrl = '/images/spoiler.png'; // served from /public

  return (
    <form onSubmit={onSubmit} className="border rounded p-3">
      {/* Part 1: star rating */}
      <div className="mb-2">
        <label className="form-label fw-semibold">
          Rate {isEdit ? 'your review' : 'this title'} (click below to vote)
        </label>
        <StarRating
          value={data.rating}
          onChange={(n) => setData('rating', n)}
          size="lg"
        />
        {errors.rating && <div className="text-danger small">{errors.rating}</div>}
      </div>

      {/* Part 2: progress */}
      <div className="mb-2">
        <label className="form-label">
          At the time of writing this, what volume/chapter are you currently on?
          <span className="text-muted"> (ex. v10c1)</span>
        </label>
        <input
          type="text"
          className="form-control"
          placeholder="e.g. v10c1"
          value={data.progress}
          onChange={(e) => setData('progress', e.target.value)}
          maxLength={50}
        />
        {errors.progress && <div className="text-danger small">{errors.progress}</div>}
      </div>

      {/* Part 3: review text (optional) */}
      <div className="mb-2">
        <div className="d-flex justify-content-between align-items-center">
          <label className="form-label mb-0">Your review (optional)</label>
          <small className="text-muted">Use the red “S” to wrap spoilers.</small>
        </div>

        <Editor
          tinymceScriptSrc="/vendor/tinymce/tinymce.min.js"  // local, not Cloud
          /* IMPORTANT for self-hosted OSS: */
          init={{
            license_key: 'gpl',
            promotion: false, // hide “Powered by” badge
            menubar: false,
            branding: false,
            height: 260,
            // Community plugins only
            plugins: 'link lists autolink emoticons code wordcount',
            toolbar:
              'undo redo | bold italic underline | bullist numlist | link emoticons | spoiler | removeformat | code',
            toolbar_mode: 'sliding',
            content_style:
              'body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans,sans-serif;font-size:14px}',
            // Register our custom spoiler button + icon
            setup: (editor) => {
              // Use your PNG as an icon by wrapping it in an SVG <image>
              // in ReviewForm.jsx (inside init.setup)
              const iconSvg = `
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
                <rect x="2" y="2" width="20" height="20" rx="4" ry="4" fill="#cf4647"/>
                <path fill="#fff" d="M12 6c-3.2 0-5 .9-5 2.7 0 2.2 2.5 2.7 4.3 2.9 1.6.2 3 .3 3 1.5 0 1.1-1.1 1.9-3.2 1.9-1.6 0-3.2-.4-4.6-1.1v2.5c1.5.7 3 .9 4.6.9 3.5 0 5.3-1.6 5.3-3.7 0-2.6-2.4-3.2-4.1-3.4-1.7-.2-3.2-.3-3.2-1.5 0-1 1.3-1.5 3-1.5 1.6 0 3.1.3 4.6 1v-2.4C15.2 6.2 13.6 6 12 6z"/>
              </svg>`;
              editor.ui.registry.addIcon('spoiler', iconSvg);

              editor.ui.registry.addButton('spoiler', {
                tooltip: 'Spoiler',
                icon: 'spoiler',
                onAction: () => {
                  const html = editor.selection.getContent({ format: 'html' });
                  editor.insertContent('[spoiler]' + (html?.trim() || 'Spoiler here') + '[/spoiler]');
                },
              });

              // Keep `<br>`s in plain text output from becoming <p>
              editor.on('BeforeSetContent', (e) => {
                if (typeof e.content === 'string') {
                  // no-op: we are allowing simple HTML; parsing of [spoiler] is done server-side/display
                }
              });
            },
            // Keep output simple; your display component can render [spoiler]…[/spoiler] accordingly
            valid_elements: '*[*]',
            convert_urls: false,
            default_link_target: '_blank',
          }}
          value={data.body}
          onEditorChange={(val) => setData('body', val)}
        />

        {errors.body && <div className="text-danger small mt-1">{errors.body}</div>}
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
