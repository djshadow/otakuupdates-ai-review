// resources/js/Pages/Genres/Index.jsx
//
// Displays a list of all genres in the system along with the number
// of series associated with each genre.  Each genre entry links to
// its individual page where users can browse series filtered by that
// genre.  Descriptions are not shown in this listing but are
// available on the genre show page.

import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function GenresIndex({ genres }) {
  return (
    <Layout title="Genres">
      <Head title="Genres" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Genres</h1>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow divide-y divide-gray-200 dark:divide-gray-700">
          {genres.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No genres found.</p>
          ) : (
            genres.map((genre) => (
              <div key={genre.id} className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md px-2">
                <div>
                  <Link
                    href={route('genres.show', genre.slug)}
                    className="text-lg font-medium text-indigo-700 dark:text-indigo-300"
                  >
                    {genre.name}
                  </Link>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {genre.series_count} series
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}