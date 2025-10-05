import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

const Badge = ({ children, className = 'bg-secondary' }) => (
  <span className={`badge ${className} me-1 mb-1`}>{children}</span>
);

export default function Random({ series, filters, types, genres, tags, languages, statuses }) {
  const [st, setSt]       = useState(filters?.st ?? '');
  const [g, setG]         = useState(filters?.g ?? '');
  const [t, setT]         = useState(filters?.t ?? '');
  const [lang, setLang]   = useState(filters?.lang ?? '');
  const [status, setStat] = useState(filters?.status ?? '');

  const reroll = () => {
    router.get(route('series.random'), {
      st, g, t, lang, status,
      r: Date.now() // cache-buster
    }, { preserveScroll: true });
  };

  const clear = () => {
    setSt(''); setG(''); setT(''); setLang(''); setStat('');
    router.get(route('series.random'), { r: Date.now() });
  };

  const title = series ? `Random Series – ${series.title}` : 'Random Series';

  return (
    <Layout title={title}>
      <Head title={title} />

      <div className="container my-3">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><Link href="/">Home</Link></li>
              <li className="breadcrumb-item active">Random Series</li>
            </ol>
          </nav>
          <button className="btn btn-primary" onClick={reroll}>
            🎲 Random!
          </button>
        </div>

        {/* Random card */}
        <div className="card mb-3">
          <div className="card-body">
            {!series ? (
              <div className="text-muted">No matching series yet. Try changing filters and hit <strong>Random!</strong></div>
            ) : (
              <div className="d-flex">
                {/* Cover */}
                <div className="me-3">
                  {series.image_url ? (
                    <img
                      src={series.image_url}
                      alt={series.title}
                      className="rounded"
                      style={{ width: 220, height: 300, objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="bg-light rounded" style={{ width: 220, height: 300 }} />
                  )}
                </div>

                {/* Right column */}
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start">
                    <h3 className="card-title mb-1">
                      <Link href={`/series/${series.slug}`} className="text-decoration-none">
                        {series.title}
                      </Link>
                    </h3>
                    <div className="ms-2">
                      {/* quick pills */}
                      {series.reviews_avg_rating && (
                        <Badge className="bg-warning text-dark">
                          ⭐ {parseFloat(series.reviews_avg_rating).toFixed(1)}
                        </Badge>
                      )}
                      <Badge className="bg-info text-dark">👥 {series.readers_count ?? 0}</Badge>
                      <Badge className="bg-light text-dark border">📝 {series.reviews_count ?? 0}</Badge>
                    </div>
                  </div>

                  <div className="mb-2 small text-muted">
                    <strong className="me-2">{series.type?.toUpperCase()}</strong>
                    {series.language && <>Language: <Link href={route('series.random', { lang: series.language })}>{series.language}</Link></>}
                    {series.status_in_coo && <span className="ms-2">Status: {series.status_in_coo}</span>}
                  </div>

                  {/* Genres */}
                  {(series.genres?.length ?? 0) > 0 && (
                    <div className="mb-2">
                      {series.genres.map(g => (
                        <Link key={g.slug}
                              className="text-decoration-none"
                              href={route('series.random', { ...filters, g: g.slug, r: Date.now() })}>
                          <Badge>{g.name}</Badge>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Tags */}
                  {(series.tags?.length ?? 0) > 0 && (
                    <div className="mb-2">
                      <div className="fw-semibold mb-1">Tags:</div>
                      {series.tags.slice(0, 18).map(tag => (
                        <Link key={tag.slug}
                              className="text-decoration-none"
                              href={route('series.random', { ...filters, t: tag.slug, r: Date.now() })}>
                          <Badge className="bg-light text-dark border">{tag.name}</Badge>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Description (clamped) */}
                  {series.description && (
                    <p className="mb-0 text-secondary" style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {series.description}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Filters (NU-style lightweight) */}
        <div className="card mb-4">
          <div className="card-header d-flex justify-content-between align-items-center">
            <strong>Filters</strong>
            <button className="btn btn-sm btn-outline-secondary" onClick={clear}>Clear Filters</button>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label">Series Type</label>
                <select className="form-select" value={st} onChange={e => setSt(e.target.value)}>
                  <option value="">Any</option>
                  {(types ?? []).map(tp => <option key={tp} value={tp}>{tp}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Genre</label>
                <select className="form-select" value={g} onChange={e => setG(e.target.value)}>
                  <option value="">Any</option>
                  {(genres ?? []).map(gg => <option key={gg.slug} value={gg.slug}>{gg.name}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Tag</label>
                <select className="form-select" value={t} onChange={e => setT(e.target.value)}>
                  <option value="">Any</option>
                  {(tags ?? []).map(tt => <option key={tt.slug} value={tt.slug}>{tt.name}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Status</label>
                <select className="form-select" value={status} onChange={e => setStat(e.target.value)}>
                  <option value="">Any</option>
                  {(statuses ?? []).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-3">
              <div className="fw-semibold mb-2">Language</div>
              {(languages ?? []).map(l => (
                <button
                  key={l}
                  type="button"
                  className={`btn btn-sm me-2 mb-2 ${lang === l ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setLang(lang === l ? '' : l)}
                >
                  {l}
                </button>
              ))}
            </div>

            <div className="mt-3 text-end">
              <button className="btn btn-primary" onClick={reroll}>Apply & Random!</button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
