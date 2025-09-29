// resources/js/Pages/Genres/Show.jsx
//
// Displays details about a single genre, including its description and
// the series associated with it.  Users can filter the series list by
// medium (type).  Results are paginated.  Each series entry displays
// a thumbnail, title, type and links to its genre and tag pages.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function GenreShow({ genre, seriesList, filters, types }) {
  // Use the type filter from the query as initial state
  const [type, setType] = useState(filters?.type || '');

  // Build options for the type selector
  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  // Handle type filter changes
  function handleFilter(e) {
    const value = e.target.value;
    setType(value);
    router.get(
      route('genres.show', genre.slug),
      { type: value },
      { preserveScroll: true }
    );
  }

  return (
    <Layout title={genre.name}>
      <Head title={`${genre.name} Genre`} />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{genre.name}</h1>
        {genre.description && (
          <p className="text-gray-700 dark:text-gray-300 max-w-prose">{genre.description}</p>
        )}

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

        {/* Series list */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow divide-y divide-gray-200 dark:divide-gray-700">
          {seriesList.data.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No series found for this genre.</p>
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
                  <p className="text-xs text-gray-500 dark:text-gray-400 space-x-1">
                    {series.genres && series.genres.length > 0 && (
                      <>
                        <span>Genres:</span>
                        {series.genres.map((g) => (
                          <span key={g.slug} className="mr-1">
                            <Link href={route('genres.show', g.slug)} className="underline">
                              {g.name}
                            </Link>
                          </span>
                        ))}
                      </>
                    )}
                    {series.tags && series.tags.length > 0 && (
                      <>
                        <span>Tags:</span>
                        {series.tags.slice(0, 3).map((t) => (
                          <span key={t.slug} className="mr-1">
                            <Link href={route('tags.show', t.slug)} className="underline">
                              {t.name}
                            </Link>
                          </span>
                        ))}
                        {series.tags.length > 3 && <span>…</span>}
                      </>
                    )}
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