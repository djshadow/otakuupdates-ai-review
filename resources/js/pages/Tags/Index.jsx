// resources/js/Pages/Tags/Index.jsx
//
// Lists all tags defined in the system along with the number of
// approved series associated with each tag.  Each tag entry links to
// the tag show page where users can browse series with that tag.

import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function TagsIndex({ tags }) {
  return (
    <Layout title="Tags">
      <Head title="Tags" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Tags</h1>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow divide-y divide-gray-200 dark:divide-gray-700">
          {tags.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No tags found.</p>
          ) : (
            tags.map((tag) => (
              <div key={tag.id} className="py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md px-2">
                <div>
                  <Link
                    href={route('tags.show', tag.slug)}
                    className="text-lg font-medium text-indigo-700 dark:text-indigo-300"
                  >
                    {tag.name}
                  </Link>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {tag.series_count} series
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}