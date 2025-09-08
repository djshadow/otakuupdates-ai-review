// resources/js/pages/Admin/Sources/Items.jsx
import React from 'react';
import { Link } from '@inertiajs/react';

export default function Items({ source, releases }) {
  const rows = releases?.data ?? [];
  const links = releases?.links ?? [];

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h4 mb-0">Items from: {source?.name || 'Source'}</h1>
        <Link className="btn btn-outline-secondary btn-sm" href="/admin/sources">Back to Sources</Link>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-striped align-middle mb-0">
            <thead>
              <tr>
                <th>Title</th>
                <th>URL</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map(r => (
                <tr key={r.id}>
                  <td>{r.release_label}</td>
                  <td>
                    {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a> : '—'}
                  </td>
                  <td className="text-capitalize">{r.status || '—'}</td>
                  <td>{r.created_at ? new Date(r.created_at).toLocaleString() : '—'}</td>
                </tr>
              )) : (
                <tr><td colSpan="4" className="text-center text-muted py-4">No items yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {links.length > 1 && (
          <div className="card-footer">
            <nav>
              <ul className="pagination mb-0">
                {links.map((l, i) => (
                  <li key={i} className={`page-item ${l.active ? 'active' : ''} ${!l.url ? 'disabled' : ''}`}>
                    {l.url ? (
                      <Link className="page-link" href={l.url} dangerouslySetInnerHTML={{ __html: l.label }} />
                    ) : (
                      <span className="page-link" dangerouslySetInnerHTML={{ __html: l.label }} />
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
