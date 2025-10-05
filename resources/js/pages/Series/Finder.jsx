import React, { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

const Badge = ({ children }) => (
  <span className="badge bg-secondary me-1 mb-1">{children}</span>
);

export default function Finder({ seriesList, filters, genres, tags, types, languages, sortables }) {
  const list   = seriesList?.data ?? [];
  const links  = seriesList?.links ?? [];

  // ----- state (initialize from filters) -----
  const [title, setTitle]                 = useState(filters?.title || filters?.contains || '');
  const [type, setType]                   = useState(filters?.type || '');
  const [languageCsv, setLanguageCsv]     = useState(filters?.languages || '');
  const [groupsInc, setGroupsInc]         = useState(filters?.groups_include || '');
  const [groupsExc, setGroupsExc]         = useState(filters?.groups_exclude || '');
  const [pubOInc, setPubOInc]             = useState(filters?.publisher_original_include || '');
  const [pubOExc, setPubOExc]             = useState(filters?.publisher_original_exclude || '');
  const [pubEInc, setPubEInc]             = useState(filters?.publisher_english_include || '');
  const [pubEExc, setPubEExc]             = useState(filters?.publisher_english_exclude || '');
  const [genresInc, setGenresInc]         = useState(filters?.genres_include || '');
  const [genresExc, setGenresExc]         = useState(filters?.genres_exclude || '');
  const [genreMode, setGenreMode]         = useState(filters?.genre_mode || 'and');
  const [tagsInc, setTagsInc]             = useState(filters?.tags_include || '');
  const [tagsExc, setTagsExc]             = useState(filters?.tags_exclude || '');
  const [tagMode, setTagMode]             = useState(filters?.tag_mode || 'or');
  const [chaptersMin, setChaptersMin]     = useState(filters?.chapters_min || '');
  const [reviewsMin, setReviewsMin]       = useState(filters?.reviews_min || '');
  const [ratingsMin, setRatingsMin]       = useState(filters?.ratings_min || '');
  const [readersMin, setReadersMin]       = useState(filters?.readers_min || '');
  const [ratingMin, setRatingMin]         = useState(filters?.rating_min || '');
  const [freqMax, setFreqMax]             = useState(filters?.release_freq_max || '');
  const [firstMin, setFirstMin]           = useState(filters?.first_release_min || '');
  const [lastMin, setLastMin]             = useState(filters?.last_release_min || '');
  const [sortBy,  setSortBy]              = useState(filters?.sort_by || (() => {
  const m = { sdate:'last_updated', title:'title', rate:'rating', ch:'chapters', readers:'readers', reviews:'reviews', cdate:'created' };
  return m[filters?.sort] || 'last_updated';
})());
  const [sortDir, setSortDir]              = useState(filters?.sort_dir || filters?.order || 'desc');

  const letterHelp                         = 'For publishers, groups, languages, tags/genres: enter comma-separated values.';

  // convenience lists
  const genreSlugs = useMemo(() => (genres ?? []).map(g => g.slug).join(', '), [genres]);
  const tagSlugs   = useMemo(() => (tags ?? []).map(t => t.slug).join(', '), [tags]);

  const submit = (e) => {
    e?.preventDefault?.();

    // Always include these:
    const params = {
      sf: 1,
    };

    // Map internal sort -> NU-like short keys
    const sortMap = {
      last_updated: 'sdate',
      title:        'title',
      rating:       'rate',
      chapters:     'ch',
      readers:      'readers',
      reviews:      'reviews',
      created:      'cdate',
    };
    const nuSort = sortMap[sortBy] || 'sdate';
    params.sort  = nuSort;              // ALWAYS include
    params.order = (sortDir || 'desc'); // ALWAYS include

    // Only include non-empty filters below
    if (title)              params.contains = title;
    if (type)               params.st = type; // series type = st
    if (languageCsv)        params.languages = languageCsv;
    if (groupsInc)          params.groups_include = groupsInc;
    if (groupsExc)          params.groups_exclude = groupsExc;
    if (pubOInc)            params.publisher_original_include = pubOInc;
    if (pubOExc)            params.publisher_original_exclude = pubOExc;
    if (pubEInc)            params.publisher_english_include = pubEInc;
    if (pubEExc)            params.publisher_english_exclude = pubEExc;
    if (genresInc)          params.genres_include = genresInc;
    if (genresExc)          params.genres_exclude = genresExc;
    if (genreMode !== 'and') params.genre_mode = genreMode;
    if (tagsInc)            params.tags_include = tagsInc;
    if (tagsExc)            params.tags_exclude = tagsExc;
    if (tagMode !== 'or')   params.tag_mode = tagMode;
    if (chaptersMin)        params.chapters_min = chaptersMin;
    if (reviewsMin)         params.reviews_min  = reviewsMin;
    if (ratingsMin)         params.ratings_min  = ratingsMin;
    if (readersMin)         params.readers_min  = readersMin;
    if (ratingMin)          params.rating_min   = ratingMin;
    if (freqMax)            params.release_freq_max = freqMax;
    if (firstMin)           params.first_release_min = firstMin;
    if (lastMin)            params.last_release_min  = lastMin;

    router.get(route('series.finder'), params, { preserveScroll: true });
  };

  const clearAll = () => {
    router.get(route('series.finder'));
  };

  return (
    <Layout title="Series Finder">
      <Head title="Series Finder" />

      <div className="container my-3">
        {/* FILTERS */}
        <form onSubmit={submit} className="card mb-3">
          <div className="card-header d-flex justify-content-between align-items-center">
            <strong>Series Finder</strong>
            <div className="small text-muted">Current Order: {sortables?.find(s=>s.value===sortBy)?.label || 'Last Updated'}, {sortDir === 'desc' ? 'Descending' : 'Ascending'}</div>
          </div>
          <div className="card-body">

            {/* row 1 — basic */}
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Series Contains</label>
                <input className="form-control" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Series contains..." />
              </div>
              <div className="col-md-3">
                <label className="form-label">Type</label>
                <select className="form-select" value={type} onChange={e=>setType(e.target.value)}>
                  <option value="">All</option>
                  {(types ?? []).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Languages <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={languageCsv} onChange={e=>setLanguageCsv(e.target.value)} placeholder="e.g. Japanese, Korean" />
                <div className="form-text">Options: {(languages ?? []).join(', ')}</div>
              </div>
            </div>

            <hr className="my-4" />

            {/* row 2 — counts */}
            <div className="row g-3">
              <div className="col-6 col-md-2">
                <label className="form-label">Chapters <span className="text-muted">[min]</span></label>
                <input type="number" min="0" className="form-control" value={chaptersMin} onChange={e=>setChaptersMin(e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">Reviews <span className="text-muted">[min]</span></label>
                <input type="number" min="0" className="form-control" value={reviewsMin} onChange={e=>setReviewsMin(e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label"># Ratings <span className="text-muted">[min]</span></label>
                <input type="number" min="0" className="form-control" value={ratingsMin} onChange={e=>setRatingsMin(e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">Readers <span className="text-muted">[min]</span></label>
                <input type="number" min="0" className="form-control" value={readersMin} onChange={e=>setReadersMin(e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">Rating <span className="text-muted">[min]</span></label>
                <input type="number" min="0" max="5" step="0.1" className="form-control" value={ratingMin} onChange={e=>setRatingMin(e.target.value)} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label">Release Freq <span className="text-muted">[max days]</span></label>
                <input type="number" min="0" step="0.1" className="form-control" value={freqMax} onChange={e=>setFreqMax(e.target.value)} />
              </div>
            </div>

            {/* row 3 — dates */}
            <div className="row g-3 mt-1">
              <div className="col-md-3">
                <label className="form-label">First Release Date <span className="text-muted">[min]</span></label>
                <input type="date" className="form-control" value={firstMin} onChange={e=>setFirstMin(e.target.value)} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Last Release Date <span className="text-muted">[min]</span></label>
                <input type="date" className="form-control" value={lastMin} onChange={e=>setLastMin(e.target.value)} />
              </div>
            </div>

            <hr className="my-4" />

            {/* row 4 — genres/tags include/exclude with modes */}
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Genres Include (slugs) <span className="text-muted ms-1">[{genreMode.toUpperCase()}]</span></label>
                <input className="form-control" value={genresInc} onChange={e=>setGenresInc(e.target.value)} placeholder={genreSlugs || 'action, fantasy, ...'} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Mode</label>
                <select className="form-select" value={genreMode} onChange={e=>setGenreMode(e.target.value)}>
                  <option value="and">AND (match all)</option>
                  <option value="or">OR (any)</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Genres Exclude (slugs)</label>
                <input className="form-control" value={genresExc} onChange={e=>setGenresExc(e.target.value)} placeholder="ecchi, yaoi, ..." />
              </div>
            </div>

            <div className="row g-3 mt-1">
              <div className="col-md-6">
                <label className="form-label">Tags Include (slugs) <span className="text-muted ms-1">[{tagMode.toUpperCase()}]</span></label>
                <input className="form-control" value={tagsInc} onChange={e=>setTagsInc(e.target.value)} placeholder={tagSlugs || 'abandoned-children, ...'} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Mode</label>
                <select className="form-select" value={tagMode} onChange={e=>setTagMode(e.target.value)}>
                  <option value="or">OR (any)</option>
                  <option value="and">AND (match all)</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Tags Exclude (slugs)</label>
                <input className="form-control" value={tagsExc} onChange={e=>setTagsExc(e.target.value)} placeholder="netorare, ..." />
              </div>
            </div>

            <hr className="my-4" />

            {/* row 5 — groups & publishers */}
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Group Include <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={groupsInc} onChange={e=>setGroupsInc(e.target.value)} placeholder="group slugs or names..." />
              </div>
              <div className="col-md-6">
                <label className="form-label">Group Exclude <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={groupsExc} onChange={e=>setGroupsExc(e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Original Publisher [Include] <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={pubOInc} onChange={e=>setPubOInc(e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Original Publisher [Exclude] <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={pubOExc} onChange={e=>setPubOExc(e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">English Publisher [Include] <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={pubEInc} onChange={e=>setPubEInc(e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="form-label">English Publisher [Exclude] <span className="text-muted">(CSV)</span></label>
                <input className="form-control" value={pubEExc} onChange={e=>setPubEExc(e.target.value)} />
              </div>
              <div className="col-12">
                <div className="form-text">{letterHelp}</div>
              </div>
            </div>

            <hr className="my-4" />

            {/* sort & actions */}
            <div className="row g-3 align-items-end">
              <div className="col-md-4">
                <label className="form-label">Sort By</label>
                <select className="form-select" value={sortBy} onChange={e=>setSortBy(e.target.value)}>
                  {(sortables ?? []).map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Order</label>
                <select className="form-select" value={sortDir} onChange={e=>setSortDir(e.target.value)}>
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
              <div className="col-md-5 text-end">
                <button type="button" className="btn btn-outline-secondary me-2" onClick={clearAll}>Clear Filters</button>
                <button type="submit" className="btn btn-primary">Apply Filters</button>
              </div>
            </div>
          </div>
        </form>

        {/* RESULTS */}
        <div className="list-group shadow-sm">
          {list.length === 0 && (
            <div className="list-group-item">No series found for these filters.</div>
          )}

          {list.map(s => (
            <div key={s.id} className="list-group-item">
              <div className="d-flex">
                {/* cover */}
                {s.image_url
                  ? <img src={s.image_url} alt={s.title} className="rounded me-3" style={{width: 80, height: 110, objectFit:'cover'}} />
                  : <div className="bg-light me-3 rounded" style={{width: 80, height: 110}} />
                }

                {/* body */}
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start">
                    <Link href={`/series/${s.slug}`} className="h5 mb-1 text-decoration-none">{s.title}</Link>
                    <div className="text-nowrap small text-muted">
                      {s.chapters_max_created_at ? new Date(s.chapters_max_created_at).toLocaleDateString() : ''}
                    </div>
                  </div>

                  <div className="small text-muted mb-1">
                    <strong className="me-2">{s.type}</strong>
                    {s.chapters_count ? <>📄 {s.chapters_count} &nbsp;</> : null}
                    👥 {s.readers_count ?? 0} &nbsp; 📝 {s.reviews_count ?? 0}
                    {s.reviews_avg_rating ? <> &nbsp; ⭐ {parseFloat(s.reviews_avg_rating).toFixed(1)}/5</> : null}
                    {s.release_frequency ? <> &nbsp; ⚡ {parseFloat(s.release_frequency).toFixed(1)}d</> : null}
                  </div>

                  <div className="mb-2">
                    {(s.genres ?? []).slice(0, 6).map(g => <Badge key={`g-${s.id}-${g.slug}`}>{g.name}</Badge>)}
                    {(s.tags ?? []).slice(0, 6).map(t => <Badge key={`t-${s.id}-${t.slug}`}>{t.name}</Badge>)}
                  </div>

                  {s.description && (
                    <div className="text-secondary" style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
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
          <nav className="mt-3 d-flex justify-content-center flex-wrap gap-2" aria-label="Pagination">
            {links.map((l, i) => l.url
              ? <Link key={i} href={l.url} className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`} dangerouslySetInnerHTML={{__html: l.label}} />
              : <span key={i} className="btn btn-sm btn-outline-secondary disabled" dangerouslySetInnerHTML={{__html: l.label}} />
            )}
          </nav>
        )}
      </div>
    </Layout>
  );
}
