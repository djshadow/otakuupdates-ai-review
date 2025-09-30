// resources/js/Pages/Series/Finder.jsx
//
// Advanced finder page for searching and filtering series across all mediums.
// Users can search by title, filter by type (anime, manga, drama, novel, etc.),
// select multiple genres and tags, and set a minimum average rating.  Results
// are paginated and displayed in a responsive list.  This component
// leverages Inertia's router to perform a GET request with query
// parameters when the form is submitted.  The page uses Tailwind CSS
// classes for styling and supports dark mode.

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Finder({ seriesList, filters, genres, tags }) {
  // Guard against undefined genres or tags props. If the controller
  // fails to provide these props (e.g. due to a database error), default
  // to empty arrays so map() and length checks do not throw.
  const genreOptions = Array.isArray(genres) ? genres : [];
  const tagOptions   = Array.isArray(tags)   ? tags   : [];

  // Local state for form fields.  Initialize from the filters prop.
  const [title, setTitle] = useState(filters?.title || '');
  const [type, setType] = useState(filters?.type || '');
  const [selectedGenres, setSelectedGenres] = useState(
    filters?.genres ? filters.genres.split(',') : []
  );
  const [selectedTags, setSelectedTags] = useState(
    filters?.tags ? filters.tags.split(',') : []
  );
  const [minRating, setMinRating] = useState(filters?.min_rating || '');

  // Options for the type select.  Extend this list if you add more mediums.
  const typeOptions = [
    { label: 'All types', value: '' },
    { label: 'Anime', value: 'anime' },
    { label: 'Manga', value: 'manga' },
    { label: 'Drama', value: 'drama' },
    { label: 'Web Novel', value: 'webnovel' },
    { label: 'Light Novel', value: 'lightnovel' },
    { label: 'Published Novel', value: 'publishednovel' },
    { label: 'Manhua', value: 'manhua' },
    { label: 'Manhwa', value: 'manhwa' },
    { label: 'Donghua', value: 'donghua' },
    { label: 'Aeni', value: 'aeni' },
    { label: 'K-Drama', value: 'kdrama' },
    { label: 'J-Drama', value: 'jdrama' },
    { label: 'C-Drama', value: 'cdrama' },
  ];

  // Handle form submission by performing a GET request via the Inertia router.
  function submit(e) {
    e.preventDefault();
    router.get(
      route('series.finder'),
      {
        title,
        type,
        genres: selectedGenres.join(','),
        tags: selectedTags.join(','),
        min_rating: minRating,
      },
      {
        preserveScroll: true,
      }
    );
  }

  // Render multi-select options for genres and tags.  Convert to simple lists.
  function handleSelectChange(setter, options) {
    return (e) => {
      const values = Array.from(e.target.selectedOptions).map((opt) => opt.value);
      setter(values);
    };
  }

  return (
    <Layout title="Series Finder">
      <Head title="Series Finder" />
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Series Finder</h1>
        {/* Search & filter form */}
        <form onSubmit={submit} className="space-y-4 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Title search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="title">
                Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 p-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter title keywords"
              />
            </div>
            {/* Type filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="type">
                Type
              </label>
              <select
                id="type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1 block w-full rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 p-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {typeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {/* Minimum rating */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="min-rating">
                Minimum Rating
              </label>
              <input
                id="min-rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="mt-1 block w-full rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 p-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="0 – 5"
              />
            </div>
            {/* Genre multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="genres">
                Genres
              </label>
              <select
                id="genres"
                multiple
                value={selectedGenres}
                onChange={handleSelectChange(setSelectedGenres, genreOptions)}
                className="mt-1 block w-full rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 p-2 focus:ring-indigo-500 focus:border-indigo-500"
                size={Math.min(genreOptions.length, 6)}
              >
                {genreOptions.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            {/* Tag multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="tags">
                Tags
              </label>
              <select
                id="tags"
                multiple
                value={selectedTags}
                onChange={handleSelectChange(setSelectedTags, tagOptions)}
                className="mt-1 block w-full rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 p-2 focus:ring-indigo-500 focus:border-indigo-500"
                size={Math.min(tagOptions.length, 6)}
              >
                {tagOptions.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Submit button */}
          <div className="pt-4">
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Search
            </button>
          </div>
        </form>

        {/* Results list */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg space-y-4">
          {seriesList?.data?.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">No series found for these filters.</p>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {seriesList.data.map((s) => (
                <div key={s.id} className="flex items-center gap-4 py-4">
                  {/* Cover thumbnail */}
                  {s.image_url ? (
                    <img
                      src={s.image_url}
                      alt={s.title}
                      className="h-16 w-12 object-cover flex-shrink-0 rounded"
                    />
                  ) : (
                    <div className="h-16 w-12 bg-gray-200 dark:bg-gray-700 flex-shrink-0 rounded" />
                  )}
                  {/* Info */}
                  <div className="flex-1">
                    <Link
                      href={`/series/${s.slug}`}
                      className="text-lg font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {s.title}
                    </Link>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {s.type}
                      {s.reviews_avg_rating && (
                        <span className="ml-2">– {parseFloat(s.reviews_avg_rating).toFixed(1)} / 5</span>
                      )}
                    </div>
                    {/* Genres and tags preview */}
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {s.genres?.length > 0 && (
                        <span>Genres: {s.genres.map((g) => g.name).join(', ')}; </span>
                      )}
                      {s.tags?.length > 0 && (
                        <span>Tags: {s.tags.map((t) => t.name).join(', ')}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* Pagination links */}
          {seriesList && seriesList.links && seriesList.links.length > 0 && (
            <nav className="flex flex-wrap items-center justify-center gap-2 pt-4" aria-label="Pagination">
              {seriesList.links.map((link) => {
                // Skip "Next" / "Prev" labels because they are auto handled with labeled arrows
                if (!link.url) return null;
                const label = link.label
                  .replace('&laquo;', '«')
                  .replace('&raquo;', '»')
                  .replace('&lsaquo;', '‹')
                  .replace('&rsaquo;', '›');
                return (
                  <Link
                    key={label + link.url}
                    href={link.url}
                    className={`px-3 py-1 rounded-md text-sm ${
                      link.active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-indigo-500 hover:text-white'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </Layout>
  );
}