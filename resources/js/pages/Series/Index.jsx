// resources/js/pages/Series/Index.jsx
import React from 'react';
import { usePage, Link } from '@inertiajs/react';

export default function Index() {
  const { props } = usePage();
  const { seriesList } = props;

  return (
    <div className="container py-5">
      <h1>All Series</h1>

      <Link href="/series/create" className="btn btn-primary mb-3">
        Add New Series
      </Link>

      <ul className="list-group">
        {seriesList.map((s) => (
          <li key={s.id} className="list-group-item">
            <Link href={`/series/${s.id}`}>{s.title}</Link> ({s.type})
          </li>
        ))}
      </ul>
    </div>
  );
}
