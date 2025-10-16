import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';

// Safe route helper (works with or without Ziggy)
const hasRoute = (name) => {
  try { return typeof route === 'function' && route().has(name); } catch { return false; }
};
const hrefGroupShow = (slug) =>
  hasRoute('group.show') ? route('group.show', { group: slug }) : `/group/${slug}`;
const hrefGroupsIndex = (pageUrl) => pageUrl || (hasRoute('groups.index') ? route('groups.index') : '/groups');

// Split an array into n nearly-equal chunks
const chunkArray = (arr, n) => {
  if (!Array.isArray(arr) || arr.length === 0 || n <= 1) return [arr || []];
  const chunks = [];
  const chunkSize = Math.ceil(arr.length / n);
  for (let i = 0; i < arr.length; i += chunkSize) chunks.push(arr.slice(i, i + chunkSize));
  return chunks;
};

export default function Index({ GroupList = {} }) {
  const groups = Array.isArray(GroupList.data) ? GroupList.data : [];

  // build 3 columns (Bootstrap grid)
  const columns = chunkArray(groups, 3);

  const links = GroupList.links; // may be array OR an HTML string depending on backend

  return (
    <Layout>
      <Head title="Groups Archive" />

      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb breadcrumb-dots justify-content-center">
          <li className="breadcrumb-item"><Link href="/">Home</Link></li>
          <li className="breadcrumb-item active" aria-current="page">Groups</li>
        </ol>
      </nav>

      <section className="pt-0">
        <div className="container" data-sticky-contaianer>
          <div className="row g-4 g-sm-5">

            <div className="mx-auto text-center mb-4">
              <p className="text-muted mb-0">
                Otaku Updates is currently tracking all groups listed on this page. If your group isn't listed, please add it at&nbsp;
                <a href="https://www.otakuupdates.com/translation-group-portal" className="text-decoration-underline">
                  Add Group
                </a>.
              </p>
            </div>

            {/* Main list */}
            <div className="col-lg-9 col-xl-9">
              <div className="row">
                {columns.map((col, idx) => (
                  <div key={`col-${idx}`} className="col-12 col-md-4 mb-4">
                    <ul className="list-unstyled mb-0">
                      {(col || []).map((g) => (
                        <li key={g.id} className="mb-2">
                          <Link className="text-decoration-underline" href={hrefGroupShow(g.slug)}>
                            {g.name || g.title || 'Untitled Group'}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {Array.isArray(links) ? (
                <nav className="mt-3 d-flex justify-content-center flex-wrap gap-2" aria-label="Pagination">
                  {links.map((l, i) =>
                    l.url ? (
                      <Link
                        key={i}
                        href={l.url}
                        className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`}
                        preserveScroll
                        dangerouslySetInnerHTML={{ __html: l.label }} // label contains &laquo; etc.
                      />
                    ) : (
                      <span
                        key={i}
                        className="btn btn-sm btn-outline-secondary disabled"
                        dangerouslySetInnerHTML={{ __html: l.label }}
                      />
                    )
                  )}
                </nav>
              ) : typeof links === 'string' && links.trim() !== '' ? (
                <div className="mt-3 text-center" dangerouslySetInnerHTML={{ __html: links }} />
              ) : null}
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />
          </div>
        </div>
      </section>
    </Layout>
  );
}
