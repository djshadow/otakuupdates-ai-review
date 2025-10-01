// resources/js/Pages/Series/Random.jsx
import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Random({ series, filters = {}, types = [], genres = [], tags = [], debug = null }) {
  // Local UI state mirrors current filters. These get pushed into the URL on submit/reroll.
  const [form, setForm] = useState({
    type:  filters?.type  ?? '',
    genre: filters?.genre ?? '',
    tag:   filters?.tag   ?? '',
  });

  // Helpers
  const randomPath = '/random-series'; // keep it simple; if you have Ziggy route name, you can swap to route('random.series')
  const go = (extra = {}) =>
    router.get(randomPath, { ...form, ...extra }, { preserveScroll: true, preserveState: true, replace: true });

  const onSubmit = (e) => {
    e.preventDefault();
    go(); // fetch with current filters
  };

  const onReroll = () => {
    go({ t: Date.now() }); // bust cache, get a new random record
  };

  const rating = useMemo(() => {
    const v = series?.reviews_avg_rating;
    if (v == null) return null;
    const n = Number(v);
    if (Number.isNaN(n)) return null;
    return n.toFixed(1);
  }, [series]);

  const readers = series?.readers_count ?? 0;

  return (
    <Layout>
      <Head title={`Random Series${series ? ` – ${series.title}` : ''}`} />

      <div className="container my-4">

        {/* Header + Actions */}
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
          <div>
            <h1 className="h3 mb-1">Random Series</h1>
            <div className="text-muted small">
              Discover something new at random. Use filters, then click <strong>Reroll</strong> to spin again.
            </div>
          </div>

          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={() => {
              setForm({ type: '', genre: '', tag: '' });
              go({ type: '', genre: '', tag: '' });
            }}>
              Reset Filters
            </button>
            <button type="button" className="btn btn-primary" onClick={onReroll}>
              <span className="me-2">🎲</span> Reroll
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <form className="card mb-4" onSubmit={onSubmit}>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                >
                  <option value="">Any</option>
                  {types.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label">Genre</label>
                <select
                  className="form-select"
                  value={form.genre}
                  onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value }))}
                >
                  <option value="">Any</option>
                  {genres.map((g) => (
                    <option key={g.id} value={g.slug}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label">Tag</label>
                <select
                  className="form-select"
                  value={form.tag}
                  onChange={(e) => setForm((f) => ({ ...f, tag: e.target.value }))}
                >
                  <option value="">Any</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.slug}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 d-flex gap-2">
              <button type="submit" className="btn btn-success">Apply Filters</button>
              <button type="button" className="btn btn-outline-primary" onClick={onReroll}>
                <span className="me-2">🎲</span> Reroll with Filters
              </button>
            </div>

            {debug && (
              <div className="form-text mt-2">
                <span className="badge bg-warning text-dark me-2">Debug</span>{debug}
              </div>
            )}
          </div>
        </form>

        {/* Content */}
        {!series ? (
          <div className="alert alert-info">
            No series matched your current filters. Try relaxing them or hit <strong>Reroll</strong>.
          </div>
        ) : (
          <div className="card shadow-sm">
            <div className="row g-0">

              {/* Cover */}
              <div className="col-12 col-md-4">
                {series.image_url ? (
                  <img
                    src={series.image_url}
                    alt={series.title}
                    className="img-fluid rounded-start h-100 object-fit-cover"
                    style={{ minHeight: 280 }}
                  />
                ) : (
                  <div className="d-flex align-items-center justify-content-center bg-light rounded-start"
                       style={{ minHeight: 280 }}>
                    <div className="text-muted">No Cover</div>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="col-12 col-md-8">
                <div className="card-body">
                  <div className="d-flex align-items-start justify-content-between flex-wrap gap-2">
                    <h2 className="h4 mb-0">{series.title}</h2>

                    {/* Pills: rating + readers */}
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge bg-primary-subtle text-primary border">
                        ★ {rating ?? '—'}
                      </span>
                      <span className="badge bg-success-subtle text-success border">
                        👥 {readers}
                      </span>
                    </div>
                  </div>

                  {/* Type */}
                  {series.type && (
                    <div className="mt-2">
                      <span className="badge bg-secondary">{series.type}</span>
                    </div>
                  )}

                  {/* Genres */}
                  {Array.isArray(series.genres) && series.genres.length > 0 && (
                    <div className="mt-3">
                      <div className="fw-semibold small text-uppercase text-muted mb-1">Genres</div>
                      <div className="d-flex flex-wrap gap-2">
                        {series.genres.map((g) => (
                          <span key={g.slug} className="badge bg-light text-dark border">{g.name}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  {Array.isArray(series.tags) && series.tags.length > 0 && (
                    <div className="mt-3">
                      <div className="fw-semibold small text-uppercase text-muted mb-1">Tags</div>
                      <div className="d-flex flex-wrap gap-2">
                        {series.tags.map((t) => (
                          <span key={t.slug} className="badge bg-light text-dark border">{t.name}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  {series.description && (
                    <div className="mt-3">
                      <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                        {series.description.length > 560
                          ? `${series.description.slice(0, 560)}…`
                          : series.description}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 d-flex flex-wrap gap-2">
                    <Link
                      href={`/series/${series.slug}`}
                      className="btn btn-primary"
                    >
                      View Full Series
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={onReroll}
                    >
                      <span className="me-2">🎲</span> Reroll
                    </button>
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
