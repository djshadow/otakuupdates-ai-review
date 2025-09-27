// resources/js/Pages/Users/Profile.jsx
//
// This page renders a user profile with fantasy‑inspired styling.  It
// preserves all existing actions (Add Release, Add Group, Add Series,
// Report Problem, Edit Logs) and organizes the user’s lists, follows,
// reviews, reading list, and logs into tabbed sections.  The layout
// adapts to small screens via stacked cards and collapsible navigation.

import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

/*
 * User Profile Page
 *
 * This page uses Bootstrap cards, tabs, and list groups to present
 * user information, actions, and various data sets (lists created,
 * follows, reviews, reading lists, user logs). The layout is
 * responsive and keeps all existing functionality such as adding
 * releases, groups, series, reporting problems and editing logs. The
 * tab state is handled via React state.
 */

// Render lists created by the user as a Bootstrap list group
function ListsCreated({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">No lists created.</p>;
  }
  return (
    <ul className="list-group">
      {data.map((list) => (
        <li key={list.id} className="list-group-item">
          <h5 className="mb-1">{list.name}</h5>
          {list.description && <p className="mb-0 text-muted small">{list.description}</p>}
        </li>
      ))}
    </ul>
  );
}

// Render lists the user is following
function ListFollowing({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">Not following any lists.</p>;
  }
  return (
    <ul className="list-group">
      {data.map((item) => (
        <li key={item.id} className="list-group-item">
          <Link href={item.url} className="text-decoration-none">
            {item.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Render user reviews
function ReviewsSection({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">No reviews written.</p>;
  }
  return (
    <div>
      {data.map((review) => (
        <div key={review.id} className="mb-3">
          <h5 className="mb-1">{review.series_title}</h5>
          <p className="mb-0 text-muted">{review.content}</p>
        </div>
      ))}
    </div>
  );
}

// Render reading list grouped by status
function ReadingListSection({ data }) {
  if (!data || Object.keys(data).length === 0) {
    return <p className="text-muted">No entries in reading list.</p>;
  }
  return (
    <div>
      {Object.keys(data).map((status) => (
        <div key={status} className="mb-4">
          <h5 className="text-primary text-capitalize mb-2">
            {status.replace(/_/g, ' ')}
          </h5>
          <ul className="list-group">
            {data[status].map((series) => (
              <li key={series.id} className="list-group-item d-flex justify-content-between align-items-center">
                <Link href={`/series/${series.slug}`} className="text-decoration-none">
                  {series.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// Render user logs
function LogsSection({ data }) {
  if (!data || data.length === 0) {
    return <p className="text-muted">No user logs available.</p>;
  }
  return (
    <ul className="list-group">
      {data.map((log, index) => (
        <li key={index} className="list-group-item">
          <small>{log}</small>
        </li>
      ))}
    </ul>
  );
}

export default function Profile({
  user,
  listsCreated = [],
  listFollowing = [],
  reviews = [],
  readingLists = {},
  userLogs = [],
}) {
  // Active tab state: lists, following, reviews, reading, logs
  const [activeTab, setActiveTab] = useState('lists');

  return (
    <Layout title={`${user.name}'s Profile`}>
      <div className="container py-4">
        {/* User info card */}
        <div className="card mb-4">
          <div className="card-body d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between">
            {/* Avatar and basic info */}
            <div className="d-flex align-items-center mb-3 mb-md-0">
              <img
                src={user.avatar || '/images/default-avatar.png'}
                alt="Avatar"
                className="rounded-circle me-3"
                width="80"
                height="80"
              />
              <div>
                <h5 className="mb-1">{user.name}</h5>
                <p className="mb-0 text-muted"><small>Joined {user.joinDate}</small></p>
                <p className="mb-0 text-muted"><small>Rank: #{user.rank}</small></p>
              </div>
            </div>
            {/* Action buttons */}
            <div className="d-flex flex-wrap gap-2">
              <Link href="/release/create" className="btn btn-primary btn-sm">Add Release</Link>
              <Link href="/group/create" className="btn btn-primary btn-sm">Add Group</Link>
              <Link href="/series/create" className="btn btn-primary btn-sm">Add Series</Link>
              <Link href="/report" className="btn btn-danger btn-sm">Report Problem</Link>
              <Link href="/logs/edit" className="btn btn-secondary btn-sm">Edit Logs</Link>
            </div>
          </div>
        </div>
        {/* Tabs navigation */}
        <ul className="nav nav-tabs mb-3" role="tablist">
          {[
            { id: 'lists', label: 'Lists Created' },
            { id: 'following', label: 'List Following' },
            { id: 'reviews', label: 'Reviews' },
            { id: 'reading', label: 'Reading List' },
            { id: 'logs', label: 'User Logs' },
          ].map((tab) => (
            <li className="nav-item" role="presentation" key={tab.id}>
              <button
                type="button"
                role="tab"
                className={activeTab === tab.id ? 'nav-link active' : 'nav-link'}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
        {/* Tab panes */}
        <div className="tab-content">
          <div className={`tab-pane fade ${activeTab === 'lists' ? 'show active' : ''}`} id="lists" role="tabpanel">
            <ListsCreated data={listsCreated} />
          </div>
          <div className={`tab-pane fade ${activeTab === 'following' ? 'show active' : ''}`} id="following" role="tabpanel">
            <ListFollowing data={listFollowing} />
          </div>
          <div className={`tab-pane fade ${activeTab === 'reviews' ? 'show active' : ''}`} id="reviews" role="tabpanel">
            <ReviewsSection data={reviews} />
          </div>
          <div className={`tab-pane fade ${activeTab === 'reading' ? 'show active' : ''}`} id="reading" role="tabpanel">
            <ReadingListSection data={readingLists} />
          </div>
          <div className={`tab-pane fade ${activeTab === 'logs' ? 'show active' : ''}`} id="logs" role="tabpanel">
            <LogsSection data={userLogs} />
          </div>
        </div>
      </div>
    </Layout>
  );
}