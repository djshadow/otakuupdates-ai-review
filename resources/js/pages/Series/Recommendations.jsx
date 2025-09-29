// resources/js/Pages/Series/Recommendations.jsx
//
// Displays a list of trending series based on how many readers have
// added the series to their reading lists.  Users can filter the
// recommendations by medium (type).  Each entry shows the ranking
// position, cover image, title, type, number of readers and the
// average rating.  Pagination preserves the current query when
// navigating between pages.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Recommendations({ seriesList, filters, types }) {
  // Local state for the type filter.  Default to the value from the
  // server-provided filters (if any).
  const [type, setType] = useState(filters?.type || '');

  // Build the list of type options.  Prepend an empty option to allow
  // selection of all types.  Capitalise the first letter of each
  // type for display.
  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  // Handler for the type filter.  Performs a GET request to the
  // current recommendations route with the selected type.  Preserve
  // scroll position so the page doesn’t jump back to the top.
  function handleFilter(e) {
    const value = e.target.value;
    setType(value);
    router.get(
      route('series.recommendations'),
      { type: value },
      { preserveScroll: true }
    );
  }

  return (
    <Layout title="Recommendation Lists">
      <Head title="Recommendation Lists" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Recommendation Lists</h1>

        {/* Filter by type */}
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

        {/* Recommendations table */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          {seriesList.data.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No recommended series found.</p>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">#</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Series</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Type</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Readers</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Average Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {seriesList.data.map((series, idx) => {
                  // Compute ranking number across paginated pages
                  const rank = (seriesList.current_page - 1) * seriesList.per_page + idx + 1;
                  return (
                    <tr key={series.id} className="hover:bg-gray-100 dark:hover:bg-gray-700">
                      <td className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200 w-12">{rank}</td>
                      <td className="px-3 py-2 flex items-center text-sm text-gray-800 dark:text-gray-200">
                        {series.image_url ? (
                          <img
                            src={series.image_url}
                            alt={series.title}
                            className="h-10 w-8 object-cover flex-shrink-0 rounded mr-3"
                          />
                        ) : (
                          <div className="h-10 w-8 bg-gray-200 dark:bg-gray-700 flex-shrink-0 rounded mr-3" />
                        )}
                        <Link
                          href={route('series.show', series.slug)}
                          className="font-medium text-indigo-700 dark:text-indigo-300"
                        >
                          {series.title}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200">
                        {series.type.charAt(0).toUpperCase() + series.type.slice(1)}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200">
                        {series.readers_count}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200">
                        {series.reviews_avg_rating ? series.reviews_avg_rating.toFixed(2) : 'No rating'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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