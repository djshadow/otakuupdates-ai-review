import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';

const Info = ({ title }) => (
  <span className="ms-1 small text-muted" title={title} role="img" aria-label="info">ℹ️</span>
);

// tiny debounce
function useDebounce(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

export default function ReleasesIndex() {
  const { props } = usePage();
  const { flash, title, releases, filters: init = {}, counts = {} } = props;

  // filters (local state mirrors URL query)
  const [status, setStatus] = useState(init.status || 'pending');
  const [type, setType] = useState(init.content_type || '');
  const [seriesId, setSeriesId] = useState(init.series_id || '');
  const [groupId, setGroupId] = useState(init.group_id || '');
  const [q, setQ] = useState(init.q || '');
  const [from, setFrom] = useState(init.from || '');
  const [to, setTo] = useState(init.to || '');
  const [sort, setSort] = useState(init.sort || 'new');
  const [perPage, setPerPage] = useState(init.per_page || 50);

  // async select options
  const [seriesOptions, setSeriesOptions] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const dq = useDebounce(q, 300);
  const dSeriesId = useDebounce(seriesId, 150);
  const dType = useDebounce(type, 150);

  // fetch series options when search/type changes
  useEffect(() => {
    let cancel = false;
    async function run() {
      setLoadingSeries(true);
      try {
        const { data } = await axios.get('/admin/lookups/series', {
          params: { q: dq || undefined, content_type: dType || undefined },
        });
        if (!cancel) setSeriesOptions(data || []);
      } catch {}
      finally { setLoadingSeries(false); }
    }
    run();
    return () => { cancel = true; };
  }, [dq, dType]);

  // fetch groups when series changes
  useEffect(() => {
    setGroupId(''); // reset group selection when series changes
    if (!dSeriesId) { setGroupOptions([]); return; }
    let cancel = false;
    async function run() {
      setLoadingGroups(true);
      try {
        const { data } = await axios.get('/admin/lookups/groups-by-series', {
          params: { series_id: dSeriesId },
        });
        if (!cancel) setGroupOptions(data || []);
      } catch {}
      finally { setLoadingGroups(false); }
    }
    run();
    return () => { cancel = true; };
  }, [dSeriesId]);

  function applyFilters(extra = {}) {
    router.get('/admin/releases', {
      status,
      content_type: type || undefined,
      series_id: seriesId || undefined,
      group_id: groupId || undefined,
      q: dq || undefined,
      from: from || undefined,
      to: to || undefined,
      sort,
      per_page: perPage,
      ...extra,
    }, { preserveScroll: true, preserveState: true, replace: true });
  }

  // auto-apply when filters change (q is debounced)
  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, type, seriesId, groupId, from, to, sort, perPage, dq]);

  function clearFilters() {
    setStatus('pending'); setType(''); setSeriesId(''); setGroupId(''); setQ(''); setFrom(''); setTo(''); setSort('new'); setPerPage(50);
    applyFilters({ page: 1 });
  }

  function approve(id) {
    router.post(`/admin/releases/${id}/approve`, {}, { preserveScroll: true });
  }
  function reject(id) {
    router.post(`/admin/releases/${id}/reject`, {}, { preserveScroll: true });
  }

  return (
    <div className="container py-4">
      {flash?.success && <div className="alert alert-success">{flash.success}</div>}
      {flash?.error && <div className="alert alert-danger">{flash.error}</div>}

      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">{title || 'Moderate Releases'}</h1>
        <div className="text-muted small">
          Pending: <strong>{counts.pending ?? 0}</strong> • Approved: <strong>{counts.approved ?? 0}</strong> • Rejected: <strong>{counts.rejected ?? 0}</strong>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            {/* Status pills */}
            <div className="col-12">
              <div className="btn-group" role="group" aria-label="Status">
                {['pending','approved','rejected','all'].map(s => (
                  <button key={s} type="button"
                    className={`btn ${status===s ? 'btn-primary' : 'btn-outline-primary'}`}
                    onClick={()=>setStatus(s)}>
                    {s[0].toUpperCase()+s.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Type */}
            <div className="col-sm-3">
              <label className="form-label mb-0">Type <Info title="Filter by series content type"/></label>
              <select className="form-select" value={type} onChange={(e)=>setType(e.target.value)}>
                <option value="">All types</option>
                <option value="novel">Novel</option>
                <option value="manga">Manga</option>
                <option value="anime">Anime</option>
                <option value="drama">Drama</option>
              </select>
            </div>

            {/* Series search + selection */}
            <div className="col-sm-5">
              <label className="form-label mb-0">Series <Info title="Type to search, then pick the series"/></label>
              <div className="input-group">
                <input className="form-control" placeholder="Search series title"
                  value={q} onChange={(e)=>setQ(e.target.value)} />
                <select className="form-select" value={seriesId} onChange={(e)=>setSeriesId(e.target.value)}>
                  <option value="">{loadingSeries ? 'Loading…' : '— Select Series —'}</option>
                  {seriesOptions.map(s => (
                    <option key={s.id} value={s.id}>{s.title}{s.content_type ? ` (${s.content_type})` : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Group (depends on series) */}
            <div className="col-sm-4">
              <label className="form-label mb-0">Group <Info title="Only groups that have releases in the selected series"/></label>
              <select className="form-select" value={groupId} onChange={(e)=>setGroupId(e.target.value)} disabled={!seriesId}>
                <option value="">{!seriesId ? 'Pick a series first' : (loadingGroups ? 'Loading…' : '— Any Group —')}</option>
                {groupOptions.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>

            {/* Dates */}
            <div className="col-sm-3">
              <label className="form-label mb-0">From</label>
              <input type="date" className="form-control" value={from || ''} onChange={(e)=>setFrom(e.target.value)} />
            </div>
            <div className="col-sm-3">
              <label className="form-label mb-0">To</label>
              <input type="date" className="form-control" value={to || ''} onChange={(e)=>setTo(e.target.value)} />
            </div>

            {/* Sort + page size */}
            <div className="col-sm-3">
              <label className="form-label mb-0">Sort</label>
              <select className="form-select" value={sort} onChange={(e)=>setSort(e.target.value)}>
                <option value="new">Newest first</option>
                <option value="old">Oldest first</option>
              </select>
            </div>
            <div className="col-sm-2">
              <label className="form-label mb-0">Per page</label>
              <select className="form-select" value={perPage} onChange={(e)=>setPerPage(Number(e.target.value))}>
                {[25,50,100,200].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div className="col-sm-1 d-flex">
              <button type="button" className="btn btn-outline-secondary ms-auto mt-auto" onClick={clearFilters}>Clear</button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="card">
        <div className="table-responsive" style={{ maxHeight: '65vh' }}>
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
              <tr>
                <th style={{ width: '12rem' }}>Date</th>
                <th>Series</th>
                <th style={{ width: '14rem' }}>Group</th>
                <th>Title</th>
                <th style={{ width: '10rem' }}>Status</th>
                <th style={{ width: '12rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {releases.data.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-muted py-4">No releases match your filters.</td></tr>
              ) : releases.data.map(r => (
                <tr key={r.id}>
                  <td className="text-nowrap">
                    <div className="small text-muted">Published</div>
                    <div>{r.published_at ? new Date(r.published_at).toLocaleString() : '—'}</div>
                    <div className="small text-muted">Added</div>
                    <div className="small">{new Date(r.created_at).toLocaleString()}</div>
                  </td>
                  <td>
                    <div className="fw-semibold">
                      {r.series ? <Link href={`/series/${r.series.slug}`}>{r.series.title}</Link> : '—'}
                    </div>
                    <div className="small text-muted">{r.series?.content_type || ''}</div>
                  </td>
                  <td>
                    <div>{r.group ? <Link href={`/group/${r.group.slug}`}>{r.group.name}</Link> : '—'}</div>
                    <div className="small text-muted">{r.source?.name ? `via ${r.source.name}` : ''}</div>
                  </td>
                  <td>
                    <div className="fw-semibold">{r.release_label || '(no title)'}</div>
                    {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="small">{r.url}</a>}
                  </td>
                  <td><span className={`badge text-bg-${r.status==='pending'?'warning':(r.status==='approved'?'success':'secondary')}`}>{r.status}</span></td>
                  <td className="text-nowrap">
                    {r.status !== 'approved' && (
                      <button className="btn btn-sm btn-success me-2" onClick={()=>approve(r.id)}>Approve</button>
                    )}
                    {r.status !== 'rejected' && (
                      <button className="btn btn-sm btn-outline-danger" onClick={()=>reject(r.id)}>Reject</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="card-footer d-flex justify-content-between align-items-center">
          <div className="small text-muted">
            Showing {releases.from}–{releases.to} of {releases.total}
          </div>
          <div className="btn-group">
            {releases.links.map((lnk, i) => (
              <button key={i} type="button"
                className={`btn btn-sm ${lnk.active ? 'btn-primary' : 'btn-outline-primary'}`}
                disabled={!lnk.url}
                onClick={()=> lnk.url && router.get(lnk.url, {}, { preserveScroll: true, preserveState: true }) }
                dangerouslySetInnerHTML={{ __html: lnk.label }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
