import React from 'react';
import { router, Link } from '@inertiajs/react';

export default function Pending({ releases }) {
  const approve = (id) => router.post(route('admin.releases.approve', id));
  const reject = (id) => router.post(route('admin.releases.reject', id));

  const normalize = (t) => {
    t = (t || '').toLowerCase();
    if (['anime', 'donghua', 'aeni'].includes(t)) return 'anime';
    if (['manga', 'manhwa', 'manhua'].includes(t)) return 'manga';
    if (['webnovel', 'publishednovel', 'lightnovel'].includes(t)) return 'novel';
    if (['kdrama', 'jdrama', 'cdrama'].includes(t)) return 'drama';
    return t;
  };

  return (
    <div className="container py-4">
      <h1 className="h3 mb-3">Pending Releases</h1>

      <div className="card">
        <div className="card-body table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Label</th>
                <th>Series</th>
                <th>Group</th>
                <th>Source</th>
                <th>Published</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {releases.data.map((r) => (
                <tr key={r.id}>
                  <td>
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.release_label}
                    </a>
                  </td>
                  <td>
                    {r.series ? (
                      <Link href={`/${normalize(r.series.type)}/${r.series.slug}`}>
                        {r.series.title}
                      </Link>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td>
                    {r.group ? (
                      <Link href={`/group/${r.group.slug}`}>{r.group.name}</Link>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td>{r.source?.name}</td>
                  <td>{r.published_at ?? '—'}</td>
                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-success me-2"
                      onClick={() => approve(r.id)}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => reject(r.id)}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
              {!releases.data.length && (
                <tr>
                  <td colSpan={6} className="text-center py-4">
                    No pending releases 🎉
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
