// resources/js/Pages/Series/Latest.jsx
//
// Displays the most recently added or updated series.  Users can filter
// by medium.  Each entry shows the cover image, title, type and the
// date the series was created.  Pagination is supported.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Latest({ seriesList, filters, types }) {
  const [type, setType] = useState(filters?.type || '');

  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  function handleFilter(e) {
    const value = e.target.value;
    setType(value);
    router.get(
      route('series.latest'),
      { type: value },
      { preserveScroll: true }
    );
  }

  return (
    <Layout title="Latest Series">
      <Head title="Latest Series" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Latest Series</h1>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          <label className="mr-2 text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="type-select">
            Filter by type:
          </label>
          <select
            id="type-select"
            value={type}
            onChange={handleFilter}
            className="rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 p-2 text-gray-800 dark:text-gray-200 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {typeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow divide-y divide-gray-200 dark:divide-gray-700">
          {seriesList.data.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No latest series found.</p>
          ) : (
            seriesList.data.map((series) => (
              <div key={series.id} className="flex items-center py-4">
                {series.image_url ? (
                  <img
                    src={series.image_url}
                    alt={series.title}
                    className="h-16 w-12 object-cover flex-shrink-0 rounded"
                  />
                ) : (
                  <div className="h-16 w-12 bg-gray-200 dark:bg-gray-700 flex-shrink-0 rounded" />
                )}
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-indigo-700 dark:text-indigo-300">
                    <Link href={route('series.show', series.slug)}>{series.title}</Link>
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {series.type.charAt(0).toUpperCase() + series.type.slice(1)}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Added on {new Date(series.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))
          )}
          {/* Pagination */}
          <div className="pt-4 flex justify-center">
            {seriesList.links && (
              <nav className="inline-flex -space-x-px">
                {seriesList.links.map((link, index) => (
                  <button
                    key={index}
                    disabled={!link.url}
                    onClick={() => {
                      if (link.url) router.visit(link.url, { preserveScroll: true });
                    }}
                    className={
                      'px-3 py-1 border text-sm ' +
                      (link.active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-600 hover:text-indigo-700 dark:hover:text-white')
                    }
                    dangerouslySetInnerHTML={{ __html: link.label }}
                  />
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}