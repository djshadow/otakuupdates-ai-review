// resources/js/Pages/Portal/Index.jsx
//
// Translation Group Portal redesigned with a tabbed interface.  Each form
// (Create Series, Create Group, Create Chapter, Report Problem) is
// displayed on its own tab, making the portal more organized and
// accessible.  The active tab can be selected via query parameter
// (?tab=series, ?tab=group, etc.) or by clicking the tab buttons.  All
// original form logic (useForm, submission, validation) is preserved.

import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

/**
 * Translation Group Portal
 *
 * This component renders the translation portal as a set of Bootstrap
 * tabs. Each tab contains a form (create series, create group,
 * create chapter, report problem). The active tab is synced with
 * the URL query (`?tab=series|group|chapter|problem`) so other pages
 * can link directly to a specific tab. All original form behaviour
 * (validation and POST routes) is preserved.
 */
export default function Index({ seriesList, groupList }) {
  // Determine initial tab from query parameter (client-side only)
  const initialTab = (() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('tab') || 'series';
    }
    return 'series';
  })();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Update both state and URL query when selecting a tab
  function selectTab(tab) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('tab', tab);
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    }
  }

  // 1. Create Series form
  const createSeriesForm = useForm({
    title: '',
    type: 'novel', // default
    description: '',
  });
  function submitSeries(e) {
    e.preventDefault();
    createSeriesForm.post(route('portal.series.store'), {
      onSuccess: () => {
        createSeriesForm.reset();
      },
    });
  }

  // 2. Create Group form
  const createGroupForm = useForm({
    name: '',
    website: '',
  });
  function submitGroup(e) {
    e.preventDefault();
    createGroupForm.post(route('portal.group.store'), {
      onSuccess: () => {
        createGroupForm.reset();
      },
    });
  }

  // 3. Create Chapter form
  const createChapterForm = useForm({
    series_id: '',
    group_id: '',
    title: '',
    chapter_number: '',
    url: '',
  });
  function submitChapter(e) {
    e.preventDefault();
    createChapterForm.post(route('portal.chapter.store'), {
      onSuccess: () => {
        createChapterForm.reset();
      },
    });
  }

  // 4. Report Problem form
  const reportProblemForm = useForm({
    subject: '',
    description: '',
  });
  function submitProblem(e) {
    e.preventDefault();
    reportProblemForm.post(route('portal.problems.store'), {
      onSuccess: () => {
        reportProblemForm.reset();
      },
    });
  }

  return (
    <Layout>
      <Head title="Translation Group Portal" />
      <div className="container py-4">
        <h1 className="h3 mb-4">Translation Group Portal</h1>
        {/* Bootstrap nav tabs */}
        <ul className="nav nav-tabs mb-3" role="tablist">
          {[
            { id: 'series', label: 'Create Series' },
            { id: 'group', label: 'Create Group' },
            { id: 'chapter', label: 'Create Chapter' },
            { id: 'problem', label: 'Report Problem' },
          ].map((tab) => (
            <li className="nav-item" role="presentation" key={tab.id}>
              <button
                type="button"
                role="tab"
                className={activeTab === tab.id ? 'nav-link active' : 'nav-link'}
                onClick={() => selectTab(tab.id)}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>
        {/* Tab panes */}
        <div className="tab-content">
          {/* Create Series Pane */}
          <div className={`tab-pane fade ${activeTab === 'series' ? 'show active' : ''}`} id="series" role="tabpanel">
            <div className="card mb-4">
              <div className="card-header">Create Series</div>
              <div className="card-body">
                <form onSubmit={submitSeries}>
                  <div className="mb-3">
                    <label className="form-label">Title</label>
                    <input
                      className="form-control"
                      value={createSeriesForm.data.title}
                      onChange={(e) => createSeriesForm.setData('title', e.target.value)}
                    />
                    {createSeriesForm.errors.title && (
                      <div className="text-danger small mt-1">{createSeriesForm.errors.title}</div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Type</label>
                    <select
                      className="form-select"
                      value={createSeriesForm.data.type}
                      onChange={(e) => createSeriesForm.setData('type', e.target.value)}
                    >
                      <option value="anime">Anime</option>
                      <option value="donghua">Donghua</option>
                      <option value="aeni">Aeni</option>
                      <option value="manga">Manga</option>
                      <option value="manhua">Manhua</option>
                      <option value="manhwa">Manhwa</option>
                      <option value="kdrama">K-Drama</option>
                      <option value="jdrama">J-Drama</option>
                      <option value="drama">C-Drama</option>
                      <option value="cdrama">Web Novel</option>
                      <option value="lightnovel">Light Novel</option>
                      <option value="publishednovel">Published Novel</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      value={createSeriesForm.data.description}
                      onChange={(e) => createSeriesForm.setData('description', e.target.value)}
                    />
                  </div>
                    <button type="submit" className="btn btn-primary" disabled={createSeriesForm.processing}>
                      Create Series
                    </button>
                </form>
              </div>
            </div>
          </div>
          {/* Create Group Pane */}
          <div className={`tab-pane fade ${activeTab === 'group' ? 'show active' : ''}`} id="group" role="tabpanel">
            <div className="card mb-4">
              <div className="card-header">Create Group</div>
              <div className="card-body">
                <form onSubmit={submitGroup}>
                  <div className="mb-3">
                    <label className="form-label">Name</label>
                    <input
                      className="form-control"
                      value={createGroupForm.data.name}
                      onChange={(e) => createGroupForm.setData('name', e.target.value)}
                    />
                    {createGroupForm.errors.name && (
                      <div className="text-danger small mt-1">{createGroupForm.errors.name}</div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Website</label>
                    <input
                      className="form-control"
                      value={createGroupForm.data.website}
                      onChange={(e) => createGroupForm.setData('website', e.target.value)}
                    />
                  </div>
                    <button type="submit" className="btn btn-primary" disabled={createGroupForm.processing}>
                      Create Group
                    </button>
                </form>
              </div>
            </div>
          </div>
          {/* Create Chapter Pane */}
          <div className={`tab-pane fade ${activeTab === 'chapter' ? 'show active' : ''}`} id="chapter" role="tabpanel">
            <div className="card mb-4">
              <div className="card-header">Create Chapter</div>
              <div className="card-body">
                <form onSubmit={submitChapter}>
                  <div className="mb-3">
                    <label className="form-label">Series</label>
                    <select
                      className="form-select"
                      value={createChapterForm.data.series_id}
                      onChange={(e) => createChapterForm.setData('series_id', e.target.value)}
                    >
                      <option value="">-- Select Series --</option>
                      {seriesList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({s.type})
                        </option>
                      ))}
                    </select>
                    {createChapterForm.errors.series_id && (
                      <div className="text-danger small mt-1">{createChapterForm.errors.series_id}</div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Group (optional)</label>
                    <select
                      className="form-select"
                      value={createChapterForm.data.group_id}
                      onChange={(e) => createChapterForm.setData('group_id', e.target.value)}
                    >
                      <option value="">-- None --</option>
                      {groupList.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Chapter Title</label>
                    <input
                      className="form-control"
                      value={createChapterForm.data.title}
                      onChange={(e) => createChapterForm.setData('title', e.target.value)}
                    />
                    {createChapterForm.errors.title && (
                      <div className="text-danger small mt-1">{createChapterForm.errors.title}</div>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Chapter Number</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createChapterForm.data.chapter_number}
                      onChange={(e) => createChapterForm.setData('chapter_number', e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">URL</label>
                    <input
                      className="form-control"
                      value={createChapterForm.data.url}
                      onChange={(e) => createChapterForm.setData('url', e.target.value)}
                    />
                  </div>
                    <button type="submit" className="btn btn-primary" disabled={createChapterForm.processing}>
                      Create Chapter
                    </button>
                </form>
              </div>
            </div>
          </div>
          {/* Report Problem Pane */}
          <div className={`tab-pane fade ${activeTab === 'problem' ? 'show active' : ''}`} id="problem" role="tabpanel">
            <div className="card mb-4">
              <div className="card-header">Report a Problem</div>
              <div className="card-body">
                <form onSubmit={submitProblem}>
                  <div className="mb-3">
                    <label className="form-label">Subject</label>
                    <input
                      className="form-control"
                      value={reportProblemForm.data.subject}
                      onChange={(e) => reportProblemForm.setData('subject', e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      value={reportProblemForm.data.description}
                      onChange={(e) => reportProblemForm.setData('description', e.target.value)}
                    />
                  </div>
                    <button type="submit" className="btn btn-primary" disabled={reportProblemForm.processing}>
                      Submit Problem
                    </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}