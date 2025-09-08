// resources/js/Pages/Home.jsx
import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';

// Helper function to format dates (MM/DD/YY)
function formatDate(dateString) {
  const d = new Date(dateString);
  return d.toLocaleDateString();
}

export default function Home({ groups, seriesByType, chapters }) {
  const [activeTab, setActiveTab] = useState('anime');

  return (
    <Layout>
        {/* Section: Latest Groups & Series */}
        <section className="pt-3 pt-lg-5">
          <div className="container">
            <div className="row g-4 g-lg-5">
              {/* Latest Groups Column */}
              <div className="col-lg-6 position-relative mb-4 mb-md-0">
                <h1 className="mb-4 mt-md-5 display-7">
                  Latest <span className="position-relative z-index-9">Groups.</span>
                </h1>
                <ul className="list-group list-group-flush">
                  {groups?.map((group) => (
                    <li key={group.id} className="list-group-item">
                      <h6 className="fw-normal">
                        <Link href={`/group/${group.slug}`}>{group.name}</Link>
                      </h6>
                    </li>
                  ))}
                </ul>
              </div>
              {/* Latest Series Column with Tabs */}
              <div className="col-lg-6 position-relative">
                <h1 className="mb-4 mt-md-5 display-7">
                  Latest <span className="position-relative z-index-9">Series.</span>
                </h1>
                {/* Tab Navigation */}
                <ul className="nav nav-pills nav-pills-primary-soft mb-3">
                  {['anime', 'manga', 'novel', 'drama'].map((type) => (
                    <li key={type} className="nav-item me-2">
                      <button
                        className={`nav-link ${activeTab === type ? 'active' : ''}`}
                        onClick={() => setActiveTab(type)}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    </li>
                  ))}
                </ul>
                {/* Tab Content */}
                <div className="tab-content">
                  {['anime', 'manga', 'novel', 'drama'].map((type) => {
                    if (activeTab === type) {
                      return (
                        <div key={type} className="tab-pane show active">
                          <ul className="list-group list-group-flush">
                            {seriesByType[type].map((item) => (
                              <li key={item.id} className="list-group-item">
                                <h6 className="fw-normal">
                                  <Link href={`/series/${item.slug}`}>{item.title}</Link>
                                </h6>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

      {/* Section: Latest Chapters and Sidebar */}
      <section className="pt-0" id="latest-chapters">
        <div className="container">
          <div className="row">
            {/* Main Content: Latest Chapters */}
            <div className="col-lg-9 col-xl-9">
              <h2>Latest Chapters</h2>
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Series</th>
                    <th>Chapter</th>
                  </tr>
                </thead>
                <tbody>
                  {chapters && chapters.length > 0 ? (
                    chapters.map((chapter) => (
                      <tr key={chapter.id}>
                        <td>{chapter.date ? formatDate(chapter.date) : ''}</td>
                        <td>
                          {chapter.series ? (
                            <Link href={`/series/${chapter.series.slug}`}>
                              {chapter.series.title}
                            </Link>
                          ) : (
                            'N/A'
                          )}
                        </td>
                        <td>
                          {chapter.title ? chapter.title : chapter.chapter_number}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3">No chapters found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />

          </div>
        </div>
      </section>


    </Layout>
  );
}
