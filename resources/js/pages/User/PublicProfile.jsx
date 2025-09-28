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
 * Updated Profile page
 *
 * This version enhances the original bootstrap‑based profile page with
 * additional functionality to mirror the richer design shown in the
 * provided screenshots.  In addition to listing created and followed
 * lists, it now displays the user’s reading list with rating and
 * review details, shows a detailed review section with star ratings
 * and timestamps, and surfaces basic contribution statistics along
 * with a recent activity log.  These new props are passed from
 * `UserProfileController.php` via Inertia.
 */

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
        <div key={review.id} className="mb-4 border-bottom pb-3">
          <h5 className="mb-1">
            <Link href={`/series/${review.series_slug}`} className="text-decoration-none">
              {review.series_title}
            </Link>
          </h5>
          {/* Star rating */}
          {review.rating != null && (
            <div className="mb-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={i < review.rating ? 'text-warning' : 'text-muted'}>
                  ★
                </span>
              ))}
            </div>
          )}
          <p className="mb-1 small text-muted" style={{ whiteSpace: 'pre-line' }}>
            {review.content}
          </p>
          <small className="text-muted">Reviewed on {review.created_at}</small>
        </div>
      ))}
    </div>
  );
}

// Render reading list grouped by status
function ReadingListSection({ data, statusLabels }) {
  // If no entries, show placeholder
  if (!data || Object.keys(data).length === 0) {
    return <p className="text-muted">No entries in reading list.</p>;
  }
  return (
    <div>
      {Object.keys(data).map((status) => (
        <div key={status} className="mb-4">
          <h5 className="text-primary text-capitalize mb-2">
            {statusLabels[status] || status.replace(/_/g, ' ')}
          </h5>
          {/* Table of reading entries with rating and review columns */}
          <div className="table-responsive">
            <table className="table table-bordered table-sm">
              <thead className="table-light">
                <tr>
                  <th scope="col" style={{ width: '3%' }}>#</th>
                  <th scope="col">Series</th>
                  <th scope="col" style={{ width: '15%' }}>Status</th>
                  <th scope="col" style={{ width: '10%' }}>Rating</th>
                  <th scope="col" style={{ width: '35%' }}>Review</th>
                </tr>
              </thead>
              <tbody>
                {data[status].map((series, idx) => (
                  <tr key={series.id}>
                    <th scope="row">{idx + 1}</th>
                    <td>
                      <Link href={`/series/${series.slug}`} className="text-decoration-none">
                        {series.title}
                      </Link>
                    </td>
                    <td>
                      {/* Show review progress if present; otherwise fall back to the status label */}
                      {series.progress
                        ? series.progress
                        : statusLabels[status] || status.replace(/_/g, ' ')}
                    </td>
                    <td>{series.rating != null ? series.rating.toFixed(1) : '—'}</td>
                    <td>{series.review ? series.review.substring(0, 100) + (series.review.length > 100 ? '…' : '') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

// Render user logs
function LogsSection({ stats, activities }) {
  // Show statistics and recent activities similar to the screenshot
  return (
    <div className="row">
      {/* Stats table */}
      <div className="col-md-6 mb-4">
        <h5 className="mb-2">Statistics</h5>
        <table className="table table-bordered table-sm">
          <tbody>
            {stats && Object.keys(stats).length > 0 ? (
              Object.keys(stats).map((key) => (
                <tr key={key}>
                  <td className="text-capitalize">{key.replace(/_/g, ' ')}</td>
                  <td className="text-end">{stats[key]}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={2} className="text-muted">
                  No statistics available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Activities table */}
      <div className="col-md-6">
        <h5 className="mb-2">Latest Activities</h5>
        {activities && activities.length > 0 ? (
          <div className="table-responsive" style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="table table-bordered table-sm">
              <thead className="table-light">
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Action</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((act, idx) => (
                  <tr key={idx}>
                    <td>{act.date}</td>
                    <td>{act.action}</td>
                    <td>{act.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted">No recent activities.</p>
        )}
      </div>
    </div>
  );
}

export default function PublicProfile({
  user,
  listsCreated = [],
  listFollowing = [],
  reviews = [],
  readingLists = {},
  stats = {},
  activities = [],
}) {
  // Active tab state: lists, following, reviews, reading, logs
  const [activeTab, setActiveTab] = useState('lists');
  // Mapping for status display names
  const statusLabels = {
    plan_to_read: 'Plan to Read',
    reading: 'Reading',
    completed: 'Completed',
    on_hold: 'On‑Hold',
    dropped: 'Dropped',
    plan_to_watch: 'Plan to Watch',
    watching: 'Watching',
  };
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
                <p className="mb-0 text-muted">
                  <small>Joined {user.join_date || user.joinDate}</small>
                </p>
                {user.rank && (
                  <p className="mb-0 text-muted">
                    <small>Rank: #{user.rank}</small>
                  </p>
                )}
              </div>
            </div>
            {/* Action buttons */}
            <div className="d-flex flex-wrap gap-2">
              <Link href="/translation-group-portal?tab=chapter" className="btn btn-primary btn-sm">Add Release</Link>
              <Link href="/translation-group-portal?tab=group" className="btn btn-primary btn-sm">Add Group</Link>
              <Link href="/translation-group-portal?tab=series" className="btn btn-primary btn-sm">Add Series</Link>
              <Link href="/translation-group-portal?tab=problem" className="btn btn-danger btn-sm">Report Problem</Link>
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
            <ReadingListSection data={readingLists} statusLabels={statusLabels} />
          </div>
          <div className={`tab-pane fade ${activeTab === 'logs' ? 'show active' : ''}`} id="logs" role="tabpanel">
            <LogsSection stats={stats} activities={activities} />
          </div>
        </div>
      </div>
    </Layout>
  );
}