// resources/js/Pages/PublicProfile.jsx
//
// Redesigned public profile page.  This component retains all existing
// functionality—displaying the user’s reading lists—while adopting a
// layout inspired by the attached design.  It introduces a user
// information panel with action buttons (Add Release, Add Group, etc.)
// and a tabbed interface for navigating between lists created,
// followed lists, reviews, the reading list and user logs.  The
// reading list content uses the same logic from the original
// implementation, grouping series by status.

import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function PublicProfile({
  user,
  readingLists = {},
  listsCreated = [],
  listFollowing = [],
  reviews = [],
  userLogs = [],
}) {
  // Human‑friendly labels for statuses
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
  // Active tab state; default to reading list since it’s the only
  // populated section by default.  Other tabs show placeholder text.
  const [activeTab, setActiveTab] = useState('reading');

  // Helper for formatting join date (if provided).  Accepts strings
  // representing ISO dates or Date objects.  Returns human‑readable
  // dates or undefined.
  function formatJoinDate(date) {
    if (!date) return undefined;
    const d = new Date(date);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  return (
    <Layout>
      <Head title={`${user.name} Profile`} />
      <div className="container mx-auto p-6 space-y-6">
        {/* Top user info card */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-2xl shadow-md p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-24 w-24 rounded-full border-4 border-indigo-500 object-cover"
              />
            ) : (
              <div className="h-24 w-24 rounded-full bg-gray-300" />
            )}
            <div>
              <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                {user.name}
              </h1>
              {/* Display join date and rank if available */}
              {formatJoinDate(user.join_date || user.created_at) && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Joined {formatJoinDate(user.join_date || user.created_at)}
                </p>
              )}
              {user.rank && (
                <p className="text-sm text-gray-500 dark:text-gray-400">Rank: #{user.rank}</p>
              )}
            </div>
          </div>
          {/* Action buttons (order matches the design) */}
          <div className="flex flex-wrap gap-2 md:justify-end">
            {/* Link action buttons to the translation portal with tab query parameters */}
            <Link
              href="/translation-group-portal?tab=chapter"
              className="px-4 py-2 bg-indigo-500 text-white rounded-full shadow hover:bg-indigo-600 transition"
            >
              Add Release
            </Link>
            <Link
              href="/translation-group-portal?tab=group"
              className="px-4 py-2 bg-indigo-500 text-white rounded-full shadow hover:bg-indigo-600 transition"
            >
              Add Group
            </Link>
            <Link
              href="/translation-group-portal?tab=series"
              className="px-4 py-2 bg-indigo-500 text-white rounded-full shadow hover:bg-indigo-600 transition"
            >
              Add Series
            </Link>
            <Link
              href="/translation-group-portal?tab=problem"
              className="px-4 py-2 bg-red-500 text-white rounded-full shadow hover:bg-red-600 transition"
            >
              Report Problem
            </Link>
            <Link
              href="/logs/edit"
              className="px-4 py-2 bg-gray-600 text-white rounded-full shadow hover:bg-gray-700 transition"
            >
              Edit Logs
            </Link>
          </div>
        </section>
        {/* Tabs and content */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-2xl shadow-md">
          {/* Tab navigation */}
          <nav
            className="flex overflow-x-auto border-b border-gray-200 dark:border-gray-700 px-6 bg-gray-100 dark:bg-gray-900 rounded-t-2xl"
            role="tablist"
          >
            {[
              { id: 'lists', label: 'Lists Created' },
              { id: 'following', label: 'List Following' },
              { id: 'reviews', label: 'Reviews' },
              { id: 'reading', label: 'Reading List' },
              { id: 'logs', label: 'User Logs' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={
                  'py-4 px-3 font-medium whitespace-nowrap border-b-2 transition-colors text-sm md:text-base ' +
                  (activeTab === tab.id
                    ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400'
                    : 'border-transparent text-gray-600 dark:text-gray-300 hover:text-indigo-500 hover:border-indigo-400')
                }
                role="tab"
              >
                {tab.label}
              </button>
            ))}
          </nav>
          {/* Tab panels */}
          <div className="p-6">
            {/* Lists Created */}
            {activeTab === 'lists' && (
              <div>
                {listsCreated && listsCreated.length > 0 ? (
                  listsCreated.map((list) => (
                    <div
                      key={list.id}
                      className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg mb-2"
                    >
                      <h4 className="font-semibold text-gray-800 dark:text-gray-100">
                        {list.name}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {list.description}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No lists created.</p>
                )}
              </div>
            )}
            {/* Lists Following */}
            {activeTab === 'following' && (
              <div>
                {listFollowing && listFollowing.length > 0 ? (
                  listFollowing.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg mb-2"
                    >
                      <Link
                        href={item.url}
                        className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {item.name}
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">Not following any lists.</p>
                )}
              </div>
            )}
            {/* Reviews */}
            {activeTab === 'reviews' && (
              <div>
                {reviews && reviews.length > 0 ? (
                  reviews.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg mb-2"
                    >
                      <h4 className="font-semibold text-gray-800 dark:text-gray-100">
                        {review.series_title}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {review.content}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No reviews written.</p>
                )}
              </div>
            )}
            {/* Reading List */}
            {activeTab === 'reading' && (
              <div>
                {statuses.length > 0 ? (
                  statuses.map((status) => (
                    <div key={status} className="mb-6">
                      <h3 className="text-lg font-semibold text-indigo-700 dark:text-indigo-400 mb-2">
                        {listDisplayNames[status] || status}
                      </h3>
                      <ul className="space-y-2">
                        {readingLists[status].map((series) => (
                          <li
                            key={series.id}
                            className="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg text-gray-800 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                          >
                            <Link
                              href={route('series.show', series.slug)}
                              className="font-medium hover:underline"
                            >
                              {series.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No series in this reading list.</p>
                )}
              </div>
            )}
            {/* User Logs */}
            {activeTab === 'logs' && (
              <div>
                {userLogs && userLogs.length > 0 ? (
                  userLogs.map((log, index) => (
                    <div key={index} className="p-2 text-sm text-gray-700 dark:text-gray-300">
                      {log}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No user logs available.</p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}