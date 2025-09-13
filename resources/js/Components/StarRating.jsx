import React from 'react';

/**
 * StarRating
 * - value: number (0..5)
 * - onChange?: (n) => void  (if omitted => read-only)
 * - size?: 'sm' | 'md' | 'lg'
 */
export default function StarRating({ value = 0, onChange, size = 'md', readOnly = false }) {
  const stars = [1, 2, 3, 4, 5];
  const cls = size === 'lg' ? 'fs-3' : size === 'sm' ? 'fs-6' : 'fs-5';

  return (
    <div role="radiogroup" aria-label="rating">
      {stars.map((s) => {
        const active = s <= Math.round(value);
        return (
          <button
            key={s}
            type="button"
            className={`btn btn-link p-0 me-1 ${cls}`}
            onClick={() => !readOnly && onChange && onChange(s)}
            title={`${s} star${s > 1 ? 's' : ''}`}
            aria-checked={active}
            role="radio"
            disabled={readOnly}
            style={{ lineHeight: 1, textDecoration: 'none' }}
          >
            <i className={`bi ${active ? 'bi-star-fill' : 'bi-star'}`}></i>
          </button>
        );
      })}
    </div>
  );
}
