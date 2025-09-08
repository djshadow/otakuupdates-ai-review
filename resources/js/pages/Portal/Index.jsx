import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Index({ seriesList, groupList }) {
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

      <div className="container">
        <h1 className="mb-4">Translation Group Portal</h1>

        {/* Create Series Form */}
        <div className="card mb-4">
          <div className="card-header">Create Series</div>
          <div className="card-body">
            <form onSubmit={submitSeries}>
              <div className="mb-3">
                <label>Title</label>
                <input
                  className="form-control"
                  value={createSeriesForm.data.title}
                  onChange={e => createSeriesForm.setData('title', e.target.value)}
                />
                {createSeriesForm.errors.title && (
                  <div className="text-danger">{createSeriesForm.errors.title}</div>
                )}
              </div>
              <div className="mb-3">
                <label>Type</label>
                <select
                  className="form-control"
                  value={createSeriesForm.data.type}
                  onChange={e => createSeriesForm.setData('type', e.target.value)}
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
                <label>Description</label>
                <textarea
                  className="form-control"
                  value={createSeriesForm.data.description}
                  onChange={e => createSeriesForm.setData('description', e.target.value)}
                />
              </div>
              <button className="btn btn-primary" disabled={createSeriesForm.processing}>
                Create Series
              </button>
            </form>
          </div>
        </div>

        {/* Create Group Form */}
        <div className="card mb-4">
          <div className="card-header">Create Group</div>
          <div className="card-body">
            <form onSubmit={submitGroup}>
              <div className="mb-3">
                <label>Name</label>
                <input
                  className="form-control"
                  value={createGroupForm.data.name}
                  onChange={e => createGroupForm.setData('name', e.target.value)}
                />
                {createGroupForm.errors.name && (
                  <div className="text-danger">{createGroupForm.errors.name}</div>
                )}
              </div>
              <div className="mb-3">
                <label>Website</label>
                <input
                  className="form-control"
                  value={createGroupForm.data.website}
                  onChange={e => createGroupForm.setData('website', e.target.value)}
                />
              </div>
              <button className="btn btn-primary" disabled={createGroupForm.processing}>
                Create Group
              </button>
            </form>
          </div>
        </div>

        {/* Create Chapter Form */}
        <div className="card mb-4">
          <div className="card-header">Create Chapter</div>
          <div className="card-body">
            <form onSubmit={submitChapter}>
              <div className="mb-3">
                <label>Series</label>
                <select
                  className="form-control"
                  value={createChapterForm.data.series_id}
                  onChange={e => createChapterForm.setData('series_id', e.target.value)}
                >
                  <option value="">-- Select Series --</option>
                  {seriesList.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.type})
                    </option>
                  ))}
                </select>
                {createChapterForm.errors.series_id && (
                  <div className="text-danger">{createChapterForm.errors.series_id}</div>
                )}
              </div>
              <div className="mb-3">
                <label>Group (optional)</label>
                <select
                  className="form-control"
                  value={createChapterForm.data.group_id}
                  onChange={e => createChapterForm.setData('group_id', e.target.value)}
                >
                  <option value="">-- None --</option>
                  {groupList.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-3">
                <label>Chapter Title</label>
                <input
                  className="form-control"
                  value={createChapterForm.data.title}
                  onChange={e => createChapterForm.setData('title', e.target.value)}
                />
                {createChapterForm.errors.title && (
                  <div className="text-danger">{createChapterForm.errors.title}</div>
                )}
              </div>
              <div className="mb-3">
                <label>Chapter Number</label>
                <input
                  type="number"
                  className="form-control"
                  value={createChapterForm.data.chapter_number}
                  onChange={e => createChapterForm.setData('chapter_number', e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label>URL</label>
                <input
                  className="form-control"
                  value={createChapterForm.data.url}
                  onChange={e => createChapterForm.setData('url', e.target.value)}
                />
              </div>
              <button className="btn btn-primary" disabled={createChapterForm.processing}>
                Create Chapter
              </button>
            </form>
          </div>
        </div>

        {/* Report a Problem Form */}
        <div className="card mb-4">
          <div className="card-header">Report a Problem</div>
          <div className="card-body">
            <form onSubmit={submitProblem}>
              <div className="mb-3">
                <label>Subject</label>
                <input
                  className="form-control"
                  value={reportProblemForm.data.subject}
                  onChange={e => reportProblemForm.setData('subject', e.target.value)}
                />
              </div>
              <div className="mb-3">
                <label>Description</label>
                <textarea
                  className="form-control"
                  value={reportProblemForm.data.description}
                  onChange={e => reportProblemForm.setData('description', e.target.value)}
                />
              </div>
              <button className="btn btn-primary" disabled={reportProblemForm.processing}>
                Submit Problem
              </button>
            </form>
          </div>
        </div>

      </div>
    </Layout>
  );
}
