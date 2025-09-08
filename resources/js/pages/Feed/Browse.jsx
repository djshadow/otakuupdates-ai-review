import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Head } from '@inertiajs/react';
import axios from 'axios';

// Small helper
const Info = ({ title }) => (
  <span className="ms-1 small text-muted" title={title} role="img" aria-label="info">ℹ️</span>
);

export default function Browse({ contentTypes = [], initial = {} }) {
  // Filters
  const [contentType, setContentType] = useState(initial?.content_type || '');
  const [seriesQuery, setSeriesQuery] = useState('');
  const [seriesOptions, setSeriesOptions] = useState([]);
  const [seriesOpen, setSeriesOpen] = useState(false);
  const [seriesSelected, setSeriesSelected] = useState(
    initial?.series_id ? { id: initial.series_id, title: '(loading...)' } : null
  );

  const [groups, setGroups] = useState([]);
  const [groupId, setGroupId] = useState(initial?.group_id || 0);

  // Chapters
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ current_page: 0, last_page: 0, next_page: null, total: 0 });
  const [loading, setLoading] = useState(false);

  // Debounce timers
  const qTimer = useRef(null);

  // Prefetch series title if we only have an id from query params
  useEffect(() => {
    if (seriesSelected && seriesSelected.title === '(loading...)') {
      axios.get('/feed/series-options', { params: { q: '', content_type: contentType } })
        .then(() => {
          // No reliable lookup-by-id endpoint here; just leave the placeholder.
        })
        .catch(() => {});
    }
  }, []); // eslint-disable-line

  // Fetch series options (debounced)
  useEffect(() => {
    clearTimeout(qTimer.current);
    if (!contentType && seriesQuery.trim() === '') {
      setSeriesOptions([]);
      return;
    }
    qTimer.current = setTimeout(() => {
      axios.get('/feed/series-options', {
        params: { q: seriesQuery.trim(), content_type: contentType || '' }
      }).then(({ data }) => {
        setSeriesOptions(data.data || []);
      }).catch(() => {});
    }, 250);
  }, [seriesQuery, contentType]);

  // When series changes -> load groups and reset chapters
  useEffect(() => {
    if (!seriesSelected?.id) {
      setGroups([]);
      setGroupId(0);
      setItems([]);
      setMeta({ current_page: 0, last_page: 0, next_page: null, total: 0 });
      return;
    }
    axios.get(`/feed/series/${seriesSelected.id}/groups`)
      .then(({ data }) => {
        const list = data.data || [];
        setGroups(list);
        setGroupId(0); // 0 == "All groups"
      })
      .catch(() => {});
  }, [seriesSelected?.id]);

  // (Re)load chapters when series or group changes
  useEffect(() => {
    if (!seriesSelected?.id) return;
    loadChapters(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seriesSelected?.id, groupId]);

  const loadChapters = async (reset = false) => {
    if (!seriesSelected?.id) return;
    if (!reset && (!meta.next_page || loading)) return;

    setLoading(true);
    try {
      const params = {
        series_id: seriesSelected.id,
        group_id: groupId || undefined,
        page: reset ? 1 : meta.next_page,
        per_page: 30,
      };
      const { data } = await axios.get('/feed/chapters', { params });
      const newItems = data.data || [];
      const newMeta  = data.meta || {};
      setItems(reset ? newItems : [...items, ...newItems]);
      setMeta(newMeta);
    } catch (e) {
      // noop
    } finally {
      setLoading(false);
    }
  };

  const onPickSeries = (opt) => {
    setSeriesSelected(opt);
    setSeriesQuery(opt?.title || '');
    setSeriesOpen(false);
  };

  const seriesDisplay = seriesSelected?.title || '';

  return (
    <div className="container py-4">
      <Head title="Feed Browser" />

      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Feed Browser</h1>
        <Link className="btn btn-outline-secondary" href="/">Back</Link>
      </div>

      {/* Filters */}
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label">
                Content Type <Info title="Filter by Novels / Manga / Anime / Drama" />
              </label>
              <select className="form-select"
                value={contentType}
                onChange={(e)=>{ setContentType(e.target.value); setSeriesSelected(null); setSeriesQuery(''); }}
              >
                <option value="">All types</option>
                {contentTypes.map(ct => <option key={ct} value={ct}>{ct.charAt(0).toUpperCase()+ct.slice(1)}</option>)}
              </select>
            </div>

            <div className="col-md-6 position-relative">
              <label className="form-label">
                Series <Info title="Search then pick a series to reveal its groups" />
              </label>
              <input
                className="form-control"
                placeholder="Search series title…"
                value={seriesSelected ? seriesDisplay : seriesQuery}
                onFocus={() => { setSeriesOpen(true); setSeriesSelected(null); }}
                onChange={(e)=>{ setSeriesQuery(e.target.value); setSeriesSelected(null); setSeriesOpen(true); }}
              />
              {seriesOpen && (seriesOptions?.length > 0 || seriesQuery.trim() !== '') && (
                <div className="position-absolute bg-white border rounded shadow-sm w-100 mt-1" style={{ zIndex: 10, maxHeight: 280, overflowY: 'auto' }}>
                  {seriesOptions.length === 0 ? (
                    <div className="p-2 text-muted small">No matches.</div>
                  ) : seriesOptions.map(opt => (
                    <button key={opt.id} type="button"
                      className="dropdown-item text-wrap"
                      onClick={()=>onPickSeries(opt)}
                    >
                      <div className="fw-semibold">{opt.title}</div>
                      <div className="small text-muted">{opt.content_type}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-md-3">
              <label className="form-label">
                Group <Info title="Restrict to a specific translation group" />
              </label>
              <select className="form-select"
                value={groupId}
                onChange={(e)=>setGroupId(parseInt(e.target.value, 10))}
                disabled={!seriesSelected?.id}
              >
                <option value={0}>All groups</option>
                {groups.map(g => (
                  <option key={g.id} value={g.id}>{g.name} ({g.count})</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Result summary */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div className="text-muted">
          {seriesSelected?.id ? (
            <>
              Showing chapters for <span className="fw-semibold">{seriesDisplay || 'selected series'}</span>
              {groupId ? <> · group <span className="fw-semibold">{groups.find(g=>g.id===groupId)?.name || groupId}</span></> : null}
            </>
          ) : (
            <>Pick a series to get started.</>
          )}
        </div>
        {seriesSelected?.id && (
          <div className="small text-muted">
            {meta.total || 0} total
          </div>
        )}
      </div>

      {/* Chapters list */}
      <div className="card">
        <div className="list-group list-group-flush">
          {items.length === 0 && seriesSelected?.id && !loading && (
            <div className="list-group-item text-muted">No chapters found.</div>
          )}

          {items.map(it => (
            <div key={it.id} className="list-group-item">
              <div className="d-flex justify-content-between align-items-start">
                <div className="me-3">
                  <div className="fw-semibold">{it.title}</div>
                  <div className="small text-muted">
                    {it.date} {it.chapterNumber ? `· Ch ${it.chapterNumber}` : ''}
                  </div>
                  {it.url && (
                    <a href={it.url} className="small" target="_blank" rel="noreferrer">
                      {it.url}
                    </a>
                  )}
                </div>
                <div className="text-end">
                  {it.group && <span className="badge bg-secondary">{it.group.name}</span>}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="list-group-item text-center text-muted">Loading…</div>
          )}
        </div>

        {seriesSelected?.id && meta.next_page && (
          <div className="card-footer text-center">
            <button type="button" className="btn btn-outline-primary" onClick={()=>loadChapters(false)} disabled={loading}>
              {loading ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
