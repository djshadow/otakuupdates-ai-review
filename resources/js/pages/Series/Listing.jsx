// resources/js/Pages/Series/Listing.jsx
//
// Provides an alphabetised listing of all approved series.  Visitors can
// filter by partial title, type (medium), or the first letter of the
// title.  Results are paginated and displayed in a table-like grid with
// thumbnail, title, type and genres/tags.  Clicking a letter in the A‑Z
// bar updates the query.  This page complements the more advanced
// search page by giving users a simple browsing experience.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Listing({ seriesList, filters, types, letters }) {
  // Local state mirrors the current filters so the form inputs are controlled.
  const [title, setTitle] = useState(filters?.title || '');
  const [type, setType] = useState(filters?.type || '');
  const [letter, setLetter] = useState(filters?.letter || '');

  // Build type select options.  Prepend an empty option for "All".
  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  // Submit handler triggers a GET request to the listing route with current filters.
  function submit(e) {
    e.preventDefault();
    router.get(
      route('series.listing'),
      {
        title,
        type,
        letter,
      },
      {
        preserveScroll: true,
      }
    );
  }

  // Clicking a letter updates the letter state and performs a GET request.
  function selectLetter(l) {
    setLetter(l);
    router.get(
      route('series.listing'),
      {
        title,
        type,
        letter: l,
      },
      {
        preserveScroll: true,
      }
    );
  }

  return (
    <Layout title="Series Listing">
      <Head title="Series Listing" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Series Listing</h1>

        {/* Filter bar */}
        <form onSubmit={submit} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          <div className="flex flex-wrap gap-4">
            {/* Title search */}
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Search title…"
              className="flex-1 min-w-[200px] rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 p-2 text-gray-800 dark:text-gray-200 focus:ring-indigo-500 focus:border-indigo-500"
            />
            {/* Type select */}
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 p-2 text-gray-800 dark:text-gray-200 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {/* Submit button */}
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Apply
            </button>
          </div>
        </form>

        {/* Letter navigation */}
        <div className="overflow-x-auto bg-white dark:bg-gray-800 p-3 rounded-xl shadow">
          <div className="flex space-x-2">
            {letters.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => selectLetter(l)}
                className={
                  'px-2 py-1 rounded ' +
                  (letter === l
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-indigo-100 dark:hover:bg-indigo-600 hover:text-indigo-700 dark:hover:text-white')
                }
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Listing */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow divide-y divide-gray-200 dark:divide-gray-700">
          {seriesList.data.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No series found for these filters.</p>
          ) : (
            seriesList.data.map((series) => (
              <div key={series.id} className="flex items-center py-4">
                {/* Thumbnail */}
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