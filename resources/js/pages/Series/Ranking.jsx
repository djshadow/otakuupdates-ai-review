// resources/js/Pages/Series/Ranking.jsx
//
// Shows a ranked list of series sorted by average review rating.  Users can
// filter by medium (type) to view rankings within a particular category.
// Each entry displays the ranking number, cover image, title, type and
// average rating.  Pagination preserves query parameters when navigating
// between pages.  When a series has no rating the row indicates
// "No rating".

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Ranking({ seriesList, filters, types }) {
  const [type, setType] = useState(filters?.type || '');

  // Build options for the type filter.  Prepend an empty option.
  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  // Apply filter when the type select changes.
  function handleFilter(e) {
    const value = e.target.value;
    setType(value);
    router.get(
      route('series.ranking'),
      { type: value },
      { preserveScroll: true }
    );
  }

  return (
    <Layout title="Series Ranking">
      <Head title="Series Ranking" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Series Ranking</h1>
        {/* Filter */}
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

        {/* Ranking table */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          {seriesList.data.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No ranked series found.</p>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">#</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Series</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Type</th>
                  <th className="px-3 py-2 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">Average Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {seriesList.data.map((series, idx) => {
                  // Determine ranking index across pages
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
                        <Link href={route('series.show', series.slug)} className="font-medium text-indigo-700 dark:text-indigo-300">
                          {series.title}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-800 dark:text-gray-200">
                        {series.type.charAt(0).toUpperCase() + series.type.slice(1)}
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