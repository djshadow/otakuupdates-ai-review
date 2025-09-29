// resources/js/Pages/Tags/Show.jsx
//
// Displays details about a single tag and lists all series associated
// with it.  Users can filter the series by medium (type).  Each
// series entry shows a thumbnail, title, type and limited lists of
// genres and tags.  Pagination preserves query parameters.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function TagShow({ tag, seriesList, filters, types }) {
  const [type, setType] = useState(filters?.type || '');

  const typeOptions = [{ label: 'All types', value: '' }].concat(
    types.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t }))
  );

  function handleFilter(e) {
    const value = e.target.value;
    setType(value);
    router.get(
      route('tags.show', tag.slug),
      { type: value },
      { preserveScroll: true }
    );
  }

  return (
    <Layout title={tag.name}>
      <Head title={`${tag.name} Tag`} />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{tag.name}</h1>
        {tag.description && (
          <p className="text-gray-700 dark:text-gray-300 max-w-prose">{tag.description}</p>
        )}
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
            <p className="text-gray-600 dark:text-gray-400">No series found for this tag.</p>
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