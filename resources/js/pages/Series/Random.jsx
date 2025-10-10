import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

const Pill = ({ active, onClick, children }) => (
  <button type="button"
          className={`btn btn-sm me-2 mb-2 ${active ? 'btn-primary' : 'btn-outline-secondary'}`}
          onClick={onClick}>
    {children}
  </button>
);

const Badge = ({ children, className = 'bg-secondary' }) => (
  <span className={`badge ${className} me-1 mb-1`}>{children}</span>
);

export default function Random({ series, filters, types, genres, tags, languages, statuses }) {
  // --- parse initial filter state (CSV -> Set) ---
  const initSet = (csv) => new Set((csv || '').split(',').map(s => s.trim()).filter(Boolean));

  const [typeSet, setTypeSet]       = useState(initSet(filters?.st));
  const [langSet, setLangSet]       = useState(initSet(filters?.lg));
  const [statusSet, setStatusSet]   = useState(initSet(filters?.ss));
  const [gIncSet, setGIncSet]       = useState(initSet(filters?.gl));
  const [gExcSet, setGExcSet]       = useState(initSet(filters?.gx));
  const [gMode, setGMode]           = useState(filters?.gm || 'and');
  const [tInc, setTInc]             = useState(initSet(filters?.tl));
  const [tExc, setTExc]             = useState(initSet(filters?.tx));
  const [tagQuick, setTagQuick]     = useState(''); // dropdown helper

  // helpers
  const toggleSet = (setFn, currSet, val) => {
    const ns = new Set(currSet);
    ns.has(val) ? ns.delete(val) : ns.add(val);
    setFn(ns);
  };
  const toCsv = (set) => Array.from(set.values()).join(',');

  const reroll = () => {
    const params = {
      st: toCsv(typeSet),
      gl: toCsv(gIncSet),
      gx: toCsv(gExcSet),
      gm: gMode,
      tl: toCsv(tInc),
      tx: toCsv(tExc),
      lg: toCsv(langSet),
      ss: toCsv(statusSet),
      r: Date.now(), // cache-buster
    };
    // drop empty keys to keep URL compact
    Object.keys(params).forEach(k => { if (params[k] === '' || params[k] === ',') delete params[k]; });
    router.get(route('series.random'), params, { preserveScroll: true });
  };

  const clearAll = () => {
    setTypeSet(new Set());
    setLangSet(new Set());
    setStatusSet(new Set());
    setGIncSet(new Set());
    setGExcSet(new Set());
    setGMode('and');
    setTInc(new Set());
    setTExc(new Set());
    router.get(route('series.random'), { r: Date.now() });
  };

  const title = series ? `Random Series – ${series.title}` : 'Random Series';

  // Chip UI for tags include/exclude
  const removeChip = (kind, slug) => {
    const map = { inc: [tInc, setTInc], exc: [tExc, setTExc] };
    const [setVal, setFn] = map[kind];
    const ns = new Set(setVal);
    ns.delete(slug);
    setFn(ns);
  };

  const addChip = (kind, slug) => {
    if (!slug) return;
    const map = { inc: [tInc, setTInc], exc: [tExc, setTExc] };
    const [setVal, setFn] = map[kind];
    const ns = new Set(setVal);
    ns.add(slug);
    setFn(ns);
  };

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
          <button className="btn btn-primary" onClick={reroll}>🎲 Random!</button>
        </div>

        {/* Result card */}
        <div className="card mb-3">
          <div className="card-body">
            {!series ? (
              <div className="text-muted">
                No matching series yet. Choose some filters below and press <strong>Random!</strong>
              </div>
            ) : (
              <div className="d-flex">
                <div className="me-3">
                  {series.image_url ? (
                    <img src={series.image_url} alt={series.title}
                         className="rounded" style={{width:220, height:300, objectFit:'cover'}} />
                  ) : (
                    <div className="bg-light rounded" style={{width:220, height:300}} />
                  )}
                </div>

                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start">
                    <h3 className="card-title mb-1">
                      <Link href={`/series/${series.slug}`} className="text-decoration-none">{series.title}</Link>
                    </h3>
                    <div className="ms-2">
                      {series.reviews_avg_rating && (
                        <Badge className="bg-warning text-dark">⭐ {parseFloat(series.reviews_avg_rating).toFixed(1)}</Badge>
                      )}
                      <Badge className="bg-info text-dark">👥 {series.readers_count ?? 0}</Badge>
                      <Badge className="bg-light text-dark border">📝 {series.reviews_count ?? 0}</Badge>
                    </div>
                  </div>

                  <div className="small text-muted mb-2">
                    <strong className="me-2">{series.type?.toUpperCase()}</strong>
                    {series.language && <>Language: <span className="me-2">{series.language}</span></>}
                    {series.status_in_coo && <Badge className="bg-success">{series.status_in_coo}</Badge>}
                  </div>

                  {(series.genres?.length ?? 0) > 0 && (
                    <div className="mb-2">
                      {series.genres.map(g => <Badge key={g.slug}>{g.name}</Badge>)}
                    </div>
                  )}

                  {(series.tags?.length ?? 0) > 0 && (
                    <div className="mb-2">
                      <div className="fw-semibold mb-1">Tags:</div>
                      {series.tags.slice(0, 18).map(tag => (
                        <Badge key={tag.slug} className="bg-light text-dark border">{tag.name}</Badge>
                      ))}
                    </div>
                  )}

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

        {/* Filters */}
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <strong>Filters</strong>
            <button className="btn btn-sm btn-outline-secondary" onClick={clearAll}>Clear Filters</button>
          </div>
          <div className="card-body">

            {/* Type grid */}
            <div className="mb-3">
              <div className="fw-semibold mb-2">Series Type</div>
              <div className="row row-cols-2 row-cols-md-4 g-2">
                {(types ?? []).map(tp => (
                  <div key={tp} className="col">
                    <div className="form-check">
                      <input className="form-check-input" type="checkbox" id={`tp-${tp}`}
                             checked={typeSet.has(tp)}
                             onChange={() => toggleSet(setTypeSet, typeSet, tp)} />
                      <label className="form-check-label" htmlFor={`tp-${tp}`}>{tp}</label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Genre grid (include, exclude, AND/OR) */}
            <div className="mb-3">
              <div className="d-flex align-items-center mb-2">
                <div className="fw-semibold me-3">Genre</div>
                <span className="text-muted me-2">[</span>
                <select className="form-select form-select-sm w-auto me-2"
                        value={gMode} onChange={(e)=>setGMode(e.target.value)}>
                  <option value="and">AND</option>
                  <option value="or">OR</option>
                </select>
                <span className="text-muted">]</span>
              </div>

              <div className="row row-cols-2 row-cols-md-4 g-2">
                {(genres ?? []).map(g => {
                  const idInc = `ginc-${g.slug}`;
                  const idExc = `gexc-${g.slug}`;
                  return (
                    <div key={g.slug} className="col">
                      <div className="d-flex align-items-center">
                        <div className="form-check me-3">
                          <input className="form-check-input" type="checkbox" id={idInc}
                                 checked={gIncSet.has(g.slug)}
                                 onChange={() => toggleSet(setGIncSet, gIncSet, g.slug)} />
                          <label className="form-check-label" htmlFor={idInc}>{g.name}</label>
                        </div>
                        <div className="form-check">
                          <input className="form-check-input" type="checkbox" id={idExc}
                                 checked={gExcSet.has(g.slug)}
                                 onChange={() => toggleSet(setGExcSet, gExcSet, g.slug)} />
                          <label className="form-check-label small text-muted" htmlFor={idExc}>Exclude</label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Language grid */}
            <div className="mb-3">
              <div className="fw-semibold mb-2">Language</div>
              <div className="row row-cols-2 row-cols-md-4 g-2">
                {(languages ?? []).map(l => (
                  <div key={l} className="col">
                    <div className="form-check">
                      <input className="form-check-input" type="checkbox" id={`lg-${l}`}
                             checked={langSet.has(l)}
                             onChange={() => toggleSet(setLangSet, langSet, l)} />
                      <label className="form-check-label" htmlFor={`lg-${l}`}>{l}</label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status ribbons */}
            <div className="mb-3">
              <div className="fw-semibold mb-2">Status</div>
              {(statuses ?? []).map(s => (
                <Pill key={s} active={statusSet.has(s)} onClick={() => toggleSet(setStatusSet, statusSet, s)}>
                  {s}
                </Pill>
              ))}
            </div>

            {/* Tag chips include / exclude */}
            <div className="mb-3">
              <div className="fw-semibold mb-1">Tags (Include)</div>
              <div className="mb-2">
                {Array.from(tInc).map(slug => (
                  <span key={`tinc-${slug}`} className="badge bg-light text-dark border me-2 mb-2">
                    {slug} <button type="button" className="btn-close btn-close-white btn-close-sm ms-1"
                                    aria-label="Remove"
                                    onClick={() => removeChip('inc', slug)} />
                  </span>
                ))}
              </div>
              <div className="input-group mb-2">
                <select className="form-select" value={tagQuick} onChange={e => setTagQuick(e.target.value)}>
                  <option value="">Select a tag…</option>
                  {(tags ?? []).map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
                </select>
                <button type="button" className="btn btn-outline-primary"
                        onClick={() => { addChip('inc', tagQuick); setTagQuick(''); }}>
                  Add
                </button>
              </div>

              <div className="fw-semibold mb-1">Tags (Exclude)</div>
              <div className="mb-2">
                {Array.from(tExc).map(slug => (
                  <span key={`texc-${slug}`} className="badge bg-danger me-2 mb-2">
                    {slug} <button type="button" className="btn-close btn-close-white btn-close-sm ms-1"
                                    aria-label="Remove"
                                    onClick={() => removeChip('exc', slug)} />
                  </span>
                ))}
              </div>
              <div className="input-group">
                <select className="form-select" value={tagQuick} onChange={e => setTagQuick(e.target.value)}>
                  <option value="">Select a tag…</option>
                  {(tags ?? []).map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
                </select>
                <button type="button" className="btn btn-outline-danger"
                        onClick={() => { addChip('exc', tagQuick); setTagQuick(''); }}>
                  Exclude
                </button>
              </div>
            </div>

            <div className="text-end">
              <button className="btn btn-primary" onClick={reroll}>Apply & Random!</button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
