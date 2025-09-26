import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function PublicProfile({ user, readingLists }) {
  // Human-friendly labels
  const listDisplayNames = {
    plan_to_read: 'Plan to Read',
    reading: 'Reading',
    completed: 'Completed',
    on_hold: 'On‑Hold',
    dropped: 'Dropped',
    plan_to_watch: 'Plan to Watch',
    watching: 'Watching',
  };

  const statuses = readingLists ? Object.keys(readingLists) : [];

  return (
    <Layout>
      <Head title={`${user.name} Profile`} />
      <div className="container py-5">
        <h1>{user.name}'s Profile</h1>
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.name}
            className="rounded-circle mb-4"
            style={{ width: '100px', height: '100px' }}
          />
        ) : (
          <div>No Avatar</div>
        )}

        {statuses.length > 0 ? (
          statuses.map((status) => (
            <div key={status} className="mb-4">
              <h3>{listDisplayNames[status] || status}</h3>
              <ul>
                {readingLists[status].map((series) => (
                  <li key={series.id}>
                    <Link href={route('series.show', series.slug)}>
                      {series.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p>No series in this reading list.</p>
        )}
      </div>
    </Layout>
  );
}
