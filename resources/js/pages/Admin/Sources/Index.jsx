// resources/js/pages/Admin/Sources/Index.jsx
import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';

export default function Index({ sources }) {
  // Handle both cases: paginator object or array
  const rows = Array.isArray(sources) ? sources : (sources?.data ?? []);
  const links = !Array.isArray(sources) ? (sources?.links ?? []) : [];
  const { flash = {} } = usePage().props || {};

  const runSource = (id) => {
    router.post(`/admin/sources/${id}/run`, {}, {
      preserveScroll: true,
      onStart: () => {/* noop */},
      onSuccess: () => {/* flash message handled by backend if you set it */},
    });
  };

  const deleteSource = (id, name) => {
    if (!confirm(`Delete source "${name}"?`)) return;
    router.delete(`/admin/sources/${id}`, { preserveScroll: true });
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Sources</h1>
        <Link className="btn btn-primary" href="/admin/sources/create">+ New Source</Link>
      </div>

      {/* flash messages */}
      {(flash.success || flash.error) && (
        <div className={`alert ${flash.success ? 'alert-success' : 'alert-danger'}`}>
          {flash.success || flash.error}
        </div>
      )}

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-striped table-hover mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Kind</th>
                  <th>Type</th>
                  <th>Interval</th>
                  <th>Active</th>
                  <th>RPM</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.length ? rows.map((s) => (
                  <tr key={s.id}>
                    <td className="align-middle">{s.name}</td>
                    <td className="align-middle text-uppercase">{s.kind}</td>
                    <td className="align-middle text-capitalize">{s.content_type}</td>
                    <td className="align-middle">{s.interval}m</td>
                    <td className="align-middle">{s.active ? 'Yes' : 'No'}</td>
                    <td className="align-middle">{s.rpm ?? '—'}</td>
                    <td className="align-middle text-end">
                      <Link className="btn btn-sm btn-outline-secondary me-2"
                        href={`/admin/sources/${s.id}/items`}>
                        View items
                      </Link>
                      <Link className="btn btn-sm btn-outline-primary me-2"
                        href={`/admin/sources/${s.id}/edit`}>
                        Edit
                      </Link>
                      <button className="btn btn-sm btn-outline-success me-2"
                        onClick={() => runSource(s.id)}>
                        Run
                      </button>
                      <button className="btn btn-sm btn-outline-danger"
                        onClick={() => deleteSource(s.id, s.name)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      No sources yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* simple paginator if backend sent paginator */}
          {links.length > 0 && (
            <nav className="p-3 d-flex justify-content-end">
              <ul className="pagination mb-0">
                {links.map((l, idx) => (
                  <li key={idx} className={`page-item ${l.active ? 'active' : ''} ${!l.url ? 'disabled' : ''}`}>
                    {l.url ? (
                      <Link className="page-link" href={l.url} dangerouslySetInnerHTML={{ __html: l.label }} />
                    ) : (
                      <span className="page-link" dangerouslySetInnerHTML={{ __html: l.label }} />
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
