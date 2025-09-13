// resources/js/Pages/Home.jsx
import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';

function formatLongDate(dateString) {
  if (!dateString) return 'Unknown Date';
  const d = new Date(dateString);
  // Friday, September 12, 2025
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

// Helper: build /extok/{hash or id}
function extokHref(chapter) {
  if (!chapter) return '#';
  const code = chapter.url_hash || chapter.id; // prefer hash if present
  return code ? `/extok/${code}` : '#';
}

// Key by YYYY-MM-DD for grouping
function dayKey(dateString) {
  if (!dateString) return 'unknown';
  const d = new Date(dateString);
  // normalize to local day key; if you prefer UTC, use toISOString().slice(0,10)
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function Home({ groups, seriesByType, chapters = [] }) {
  const [activeTab, setActiveTab] = useState('anime');

  // Group chapters by day (newest day first, and within day keep incoming order)
  const chaptersByDay = useMemo(() => {
    const map = {};
    chapters.forEach((ch) => {
      const k = dayKey(ch.date);
      if (!map[k]) map[k] = [];
      map[k].push(ch);
    });
    const keys = Object.keys(map)
      .sort((a, b) => (a === 'unknown' ? 1 : b === 'unknown' ? -1 : new Date(b) - new Date(a)));
    return { keys, map };
  }, [chapters]);

  return (
    <Layout>
      {/* Section: Latest Groups & Series */}
      <section className="pt-3 pt-lg-5">
        <div className="container">
          <div className="row g-4 g-lg-5">
            {/* Latest Groups Column */}
            <div className="col-lg-6 position-relative mb-4 mb-md-0">
              <h1 className="mb-4 mt-md-5 display-7">
                Latest <span className="position-relative z-index-9">Groups.</span>
              </h1>
              <ul className="list-group list-group-flush">
                {groups?.map((group) => (
                  <li key={group.id} className="list-group-item">
                    <h6 className="fw-normal">
                      <Link href={`/group/${group.slug}`}>{group.name}</Link>
                    </h6>
                  </li>
                ))}
              </ul>
            </div>

            {/* Latest Series Column with Tabs */}
            <div className="col-lg-6 position-relative">
              <h1 className="mb-4 mt-md-5 display-7">
                Latest <span className="position-relative z-index-9">Series.</span>
              </h1>

              {/* Tab Navigation */}
              <ul className="nav nav-pills nav-pills-primary-soft mb-3">
                {['anime', 'manga', 'novel', 'drama'].map((type) => (
                  <li key={type} className="nav-item me-2">
                    <button
                      className={`nav-link ${activeTab === type ? 'active' : ''}`}
                      onClick={() => setActiveTab(type)}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  </li>
                ))}
              </ul>

              {/* Tab Content */}
              <div className="tab-content">
                {['anime', 'manga', 'novel', 'drama'].map((type) =>
                  activeTab === type ? (
                    <div key={type} className="tab-pane show active">
                      <ul className="list-group list-group-flush">
                        {(seriesByType?.[type] || []).map((item) => (
                          <li key={item.id} className="list-group-item">
                            <h6 className="fw-normal">
                              <Link href={`/series/${item.slug}`}>{item.title}</Link>
                            </h6>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Latest Chapters (NovelUpdates-style) */}
      <section className="pt-0" id="latest-chapters">
        <div className="container">
          <div className="row">
            {/* Main Content: Latest Chapters */}
            <div className="col-lg-9 col-xl-9">
              <h2 className="mb-3">Latest Chapters</h2>

              {chaptersByDay.keys.length === 0 ? (
                <div className="alert alert-light">No chapters found.</div>
              ) : (
                chaptersByDay.keys.map((k) => {
                  const dayList = chaptersByDay.map[k];
                  const anyDate = dayList.find((ch) => !!ch?.date)?.date || null;

                  return (
                    <div key={k} className="mb-4">
                      <h5 className="fw-semibold mb-2">
                        {k === 'unknown' ? 'Unknown Date' : formatLongDate(anyDate)}
                      </h5>

                      <div className="table-responsive">
                        <table className="table table-striped align-middle mb-0">
                          <thead>
                            <tr>
                              <th style={{ width: '48%' }}>Title</th>
                              <th style={{ width: '22%' }}>Release</th>
                              <th style={{ width: '30%' }}>Group</th>
                            </tr>
                          </thead>
                          <tbody>
                            {dayList.map((chapter) => {
                              const series = chapter.series || chapter?.release?.series || null;
                              const group =
                                chapter.group || chapter?.release?.group || null;

                              const titleText = series?.title || chapter.series_title || '—';
                              const releaseText =
                                chapter.title || chapter.chapter_number || '—';

                              const hasExternal = !!chapter.url;

                              return (
                                <tr key={chapter.id}>
                                  {/* Title -> series page */}
                                  <td>
                                    {series?.slug ? (
                                      <Link href={`/series/${series.slug}`}>{titleText}</Link>
                                    ) : (
                                      titleText
                                    )}
                                  </td>

                                  {/* Release -> extok hashed redirect (new tab) */}
                                  <td>
                                    {hasExternal ? (
                                      <a
                                        href={extokHref(chapter)}
                                        target="_blank"
                                        rel="noopener noreferrer nofollow"
                                        className="text-decoration-underline"
                                      >
                                        {releaseText}
                                      </a>
                                    ) : (
                                      releaseText
                                    )}
                                  </td>

                                  {/* Group -> group page */}
                                  <td>
                                    {group?.slug ? (
                                      <Link href={`/group/${group.slug}`}>{group.name}</Link>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />
          </div>
        </div>
      </section>
    </Layout>
  );
}
