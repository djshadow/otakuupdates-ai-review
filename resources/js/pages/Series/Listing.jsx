import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

const Badge = ({ children }) => (
  <span className="badge bg-secondary me-1 mb-1">{children}</span>
);

function toLabelish(s) {
  if (!s) return '';
  return String(s)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

export default function Listing({ seriesList, filters, types, letters, sortables }) {
  const list  = seriesList?.data ?? [];
  const links = seriesList?.links ?? [];

  // derive sort options robustly
  const sortOptions = React.useMemo(() => {
    if (Array.isArray(sortables)) {
      // could be ["title","last_updated"] or [{value,label}]
      if (sortables.length && typeof sortables[0] === 'object') {
        return sortables.map(o => ({ value: o.value, label: o.label ?? toLabelish(o.value) }));
      }
      return sortables.map(v => ({ value: v, label: toLabelish(v) }));
    }
    if (sortables && typeof sortables === 'object') {
      return Object.entries(sortables).map(([value, label]) => ({ value, label: label ?? toLabelish(value) }));
    }
    // safe defaults aligned to controller keys
    return [
      { value: 'last_updated', label: 'Last Updated' },
      { value: 'title',        label: 'Title' },
      { value: 'rating',       label: 'Rating' },
      { value: 'chapters',     label: 'Chapters' },
      { value: 'readers',      label: 'Readers' },
      { value: 'reviews',      label: 'Reviews' },
      { value: 'created',      label: 'Created' },
    ];
  }, [sortables]);

  const [q, setQ]             = React.useState(filters?.title ?? filters?.q ?? '');
  const [type, setType]       = React.useState(filters?.type ?? '');
  const [letter, setLetter]   = React.useState(filters?.letter ?? '');
  const [sortBy, setSortBy]   = React.useState(filters?.sort_by ?? (sortOptions[0]?.value ?? 'last_updated'));
  const [sortDir, setSortDir] = React.useState(filters?.sort_dir ?? 'desc');

  const apply = React.useCallback((patch = {}) => {
    const payload = {
      // send both UI and NU params for perfect back-compat
      q,
      title: q,
      type,
      letter,
      sort_by: sortBy,
      sort_dir: sortDir,
      // NU-style equivalents
      sort: filters?.sort ?? undefined, // will be normalized by controller if provided
      order: sortDir,
      dir: sortDir,
      ...patch,
    };
    router.get(
      route('series.listing'),
      payload,
      { preserveScroll: true, preserveState: true, replace: true }
    );
  }, [q, type, letter, sortBy, sortDir, filters?.sort]);

  const submit = (e) => {
    e?.preventDefault?.();
    apply(); // uses current state
  };

  const clear = () => {
    setQ('');
    setType('');
    setLetter('');
    setSortBy(sortOptions[0]?.value ?? 'last_updated');
    setSortDir('desc');
    router.get(route('series.listing'), {}, { preserveScroll: true, preserveState: false, replace: true });
  };

  return (
    <Layout title="Series Listing">
      <Head title="Series Listing" />
      <div className="container my-3">

        {/* quick filters */}
        <form onSubmit={submit} className="card mb-3">
          <div className="card-body">
            <div className="row g-3 align-items-end">
              <div className="col-md-4">
                <label className="form-label">Search Title</label>
                <input className="form-control" value={q} onChange={e=>setQ(e.target.value)} />
              </div>

              <div className="col-md-3">
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={e => { setType(e.target.value); }}
                >
                  <option value="">All</option>
                  {(types ?? []).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="col-md-3">
                <label className="form-label">Sort By</label>
                <select
                  className="form-select"
                  value={sortBy}
                  onChange={e => {
                    const next = e.target.value;
                    setSortBy(next);
                    apply({ sort_by: next, sort: undefined }); // let server map UI key; clear NU override
                  }}
                >
                  {sortOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              <div className="col-md-2">
                <label className="form-label">Order</label>
                <select
                  className="form-select"
                  value={sortDir}
                  onChange={e => {
                    const next = e.target.value;
                    setSortDir(next);
                    apply({ sort_dir: next, order: next, dir: next });
                  }}
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
            </div>

            {/* letters */}
            <div className="mt-3">
              {(letters ?? []).map(L => {
                const Ls = String(L);
                const active = (letter || '') === Ls;
                return (
                  <button
                    key={Ls}
                    type="button"
                    className={`btn btn-sm me-1 mb-1 ${active ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => {
                      const next = active ? '' : Ls;
                      setLetter(next);
                      apply({ letter: next });
                    }}
                  >
                    {Ls}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 text-end">
              <button type="button" className="btn btn-outline-secondary me-2" onClick={clear}>Clear</button>
              <button type="submit" className="btn btn-primary">Apply</button>
            </div>
          </div>
        </form>

        {/* results */}
        <div className="list-group shadow-sm">
          {list.length === 0 && <div className="list-group-item">No series found.</div>}

          {list.map(s => (
            <div key={s.id} className="list-group-item">
              <div className="d-flex">
                {s.image_url
                  ? <img src={s.image_url} alt={s.title} className="rounded me-3" style={{width:80, height:110, objectFit:'cover'}} />
                  : <div className="bg-light rounded me-3" style={{width:80, height:110}} />
                }
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between">
                    <Link href={`/series/${s.slug}`} className="h5 mb-1 text-decoration-none">{s.title}</Link>
                    <div className="small text-muted">
                      {s.chapters_max_created_at ? new Date(s.chapters_max_created_at).toLocaleDateString() : ''}
                    </div>
                  </div>
                  <div className="small text-muted mb-1">
                    <strong className="me-2">{s.type}</strong>
                    {s.chapters_count ? <>📄 {s.chapters_count} &nbsp;</> : null}
                    👥 {s.readers_count ?? 0} &nbsp; 📝 {s.reviews_count ?? 0}
                    {s.reviews_avg_rating ? <> &nbsp; ⭐ {parseFloat(s.reviews_avg_rating).toFixed(1)}/5</> : null}
                  </div>
                  <div className="mb-2">
                    {(s.genres ?? []).slice(0,6).map(g => <Badge key={`g-${s.id}-${g.slug}`}>{g.name}</Badge>)}
                    {(s.tags ?? []).slice(0,6).map(t => <Badge key={`t-${s.id}-${t.slug}`}>{t.name}</Badge>)}
                  </div>
                  {s.description && (
                    <div className="text-secondary" style={{display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden'}}>
                      {s.description}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* pagination */}
        {Array.isArray(links) && links.length > 0 && (
          <nav className="mt-3 d-flex justify-content-center flex-wrap gap-2">
            {links.map((l,i) => l.url
              ? <Link key={i} href={l.url} className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`} dangerouslySetInnerHTML={{__html:l.label}} />
              : <span key={i} className="btn btn-sm btn-outline-secondary disabled" dangerouslySetInnerHTML={{__html:l.label}} />
            )}
          </nav>
        )}
      </div>
    </Layout>
  );
}
