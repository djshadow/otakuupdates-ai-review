import React, { useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

function formatCount(n) {
  if (typeof n !== 'number') return '0';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
}

export default function Random({ series, filters, types = [], genres = [], tags = [], debug }) {
  const currentType  = filters?.type ?? '';
  const currentGenre = filters?.genre ?? '';
  const currentTag   = filters?.tag ?? '';

  const genreOptions = Array.isArray(genres) ? genres : [];
  const tagOptions   = Array.isArray(tags) ? tags : [];
  const seriesGenres = useMemo(() => (series?.genres ?? []), [series]);
  const seriesTags   = useMemo(() => (series?.tags ?? []), [series]);

  const rating = typeof series?.reviews_avg_rating === 'number'
    ? Number(series.reviews_avg_rating.toFixed(1))
    : null;

  const readers = typeof series?.readers_count === 'number'
    ? series.readers_count
    : 0;

  function reroll(extra = {}) {
    const data = {
      type: currentType || undefined,
      genre: currentGenre || undefined,
      tag: currentTag || undefined,
      t: Date.now(), // avoid caching
      ...extra,
    };
    router.get(route('series.random'), data, {
      preserveScroll: true,
      preserveState: false,
      replace: true,
    });
  }

  return (
    <Layout>
      <Head title="Random Series" />

      <div className="container py-4">
        <div className="d-flex align-items-center mb-3">
          <h1 className="mb-0">Random Series</h1>
          <button
            type="button"
            className="btn btn-primary btn-sm ms-3"
            onClick={() => reroll()}
            title="Roll another random series"
          >
            🎲 Roll Again
          </button>
        </div>

        {/* Filters */}
        <div className="card mb-4">
          <div className="card-body">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const type  = form.type.value || undefined;
                const genre = form.genre.value || undefined;
                const tag   = form.tag.value || undefined;
                reroll({ type, genre, tag });
              }}
              className="row g-3"
            >
              <div className="col-md-4">
                <label className="form-label">Type</label>
                <select name="type" defaultValue={currentType} className="form-select">
                  <option value="">Any</option>
                  {types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label">Genre</label>
                <select name="genre" defaultValue={currentGenre} className="form-select">
                  <option value="">Any</option>
                  {genreOptions.map((g) => (
                    <option key={g.id} value={g.slug}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-4">
                <label className="form-label">Tag</label>
                <select name="tag" defaultValue={currentTag} className="form-select">
                  <option value="">Any</option>
                  {tagOptions.map((t) => (
                    <option key={t.id} value={t.slug}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div className="col-12 d-flex gap-2">
                <button type="submit" className="btn btn-outline-secondary">
                  Apply Filters + Roll
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => reroll({ type: undefined, genre: undefined, tag: undefined })}
                >
                  Clear Filters + Roll
                </button>
              </div>
            </form>
            {debug && (
              <div className="text-muted small mt-2">
                <em>{debug}</em>
              </div>
            )}
          </div>
        </div>

        {!series ? (
          <div className="alert alert-warning">
            No series found for the current filter(s). Try adjusting the filters and roll again.
          </div>
        ) : (
          <div className="card shadow-sm">
            <div className="row g-0">
              <div className="col-md-4">
                <div className="ratio ratio-3x4 h-100">
                  {series.image_url ? (
                    <img
                      src={series.image_url}
                      alt={series.title}
                      className="img-fluid rounded-start object-fit-cover"
                    />
                  ) : (
                    <div className="d-flex align-items-center justify-content-center bg-light rounded-start">
                      <span className="text-muted">No Cover</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="col-md-8">
                <div className="card-body">
                  <div className="d-flex align-items-start justify-content-between">
                    <div>
                      <h2 className="card-title mb-1">{series.title}</h2>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {series.type && (
                          <span className="badge bg-primary text-uppercase">{series.type}</span>
                        )}
                        {/* Pills */}
                        {rating !== null && (
                          <span className="badge bg-success">
                            ★ {rating}
                          </span>
                        )}
                        <span className="badge bg-secondary">
                          👥 {formatCount(readers)}
                        </span>
                      </div>
                    </div>

                    <div className="text-end">
                      <Link href={route('series.show', series.slug)} className="btn btn-success btn-sm">
                        View Series Page
                      </Link>
                    </div>
                  </div>

                  {/* Genres */}
                  {seriesGenres.length > 0 && (
                    <div className="mt-3">
                      <div className="fw-semibold mb-1">Genres</div>
                      <div className="d-flex flex-wrap gap-2">
                        {seriesGenres.map((g) => (
                          <span key={g.id} className="badge bg-secondary">
                            {g.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  {seriesTags.length > 0 && (
                    <div className="mt-3">
                      <div className="fw-semibold mb-1">Tags</div>
                      <div className="d-flex flex-wrap gap-2">
                        {seriesTags.map((t) => (
                          <span key={t.id} className="badge bg-light text-dark border">
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  {series.description && (
                    <div className="mt-3">
                      <div className="fw-semibold mb-1">Description</div>
                      <p className="mb-0 text-muted" style={{ whiteSpace: 'pre-line' }}>
                        {series.description.length > 600
                          ? series.description.slice(0, 600) + '…'
                          : series.description}
                      </p>
                    </div>
                  )}

                  <div className="mt-4 d-flex gap-2">
                    <button type="button" className="btn btn-primary" onClick={() => reroll()}>
                      🎲 Roll Again
                    </button>
                    <Link href={route('series.show', series.slug)} className="btn btn-outline-secondary">
                      Go to Series Page
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
