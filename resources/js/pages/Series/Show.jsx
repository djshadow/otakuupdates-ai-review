// resources/js/pages/Series/Show.jsx
import React, { useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';
import ChapterTable from '@/Components/ChapterTable';
import ReadingListManager from '@/Components/ReadingListManager';

// Reviews widgets
import ReviewForm from '@/Components/ReviewForm';
import ReviewItem from '@/Components/ReviewItem';
import StarRating from '@/Components/StarRating';

export default function SeriesShow() {
  const { props } = usePage();

  // make sure these are provided from controller: series, sort, reviews, myReview, auth
  const { series, userPivotStatus, sort, myReview } = props;
  const authUser = props?.auth?.user || null;

  const [activeTab, setActiveTab] = useState('desc');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(series?.chapters?.length / itemsPerPage) || 1;
  const currentChapters = series?.chapters
    ? series.chapters.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
    : [];

  // average rating in the header
  const displayAvg = Number.isFinite(series?.avg_rating)
    ? Number(series.avg_rating)
    : (series?.rating && !isNaN(series.rating) ? Number(series.rating) : 0);

  // reviews list (server-sorted if provided)
  const reviews = Array.isArray(props.reviews) ? props.reviews : (series?.reviews || []);

  const onChangeSort = (val) => {
    router.get(
      window.location.pathname,
      { sort: val },
      { preserveScroll: true, preserveState: true, replace: true }
    );
  };

  return (
    <Layout>
      <Head title={series.series_name || series.title} />

      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="my-3">
        <ol className="breadcrumb breadcrumb-dots justify-content-center">
          <li className="breadcrumb-item">
            <Link href="/"><i className="bi bi-house me-1"></i> Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link href="/novelslisting">Novel</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {series.series_name || series.title}
          </li>
        </ol>
      </nav>

      <div className="container">
        <div className="row">
          {/* Main Content */}
          <div className="col-lg-9 col-xl-9">
            <ReadingListManager series={series} userSeriesStatus={userPivotStatus} />

            <div className="row mb-4">
              <div className="col-md-8">
                <h5 className="mb-4">
                  <span className="position-relative">{series.series_name || series.title}</span>
                </h5>
                <p className="mb-2">{series.associated_names}</p>

                {/* Rating + tags card */}
                <div className="card bg-light mb-4">
                  <div className="row align-items-center g-4">
                    <div className="col-auto">
                      <div className="d-flex align-items-center">
                        <StarRating value={displayAvg} readOnly />
                        <span id="overall-rating" className="h6 ms-2">
                          {displayAvg.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="col">
                      {Array.isArray(series?.genres) && series.genres.length > 0 && (
                        <div className="mt-2 mt-md-0">
                          <i className="fa-solid fa-tags text-warning me-2"></i> Tags:
                          <ul className="list-inline mb-0">
                            {series.genres.map((genre) => (
                              <li key={genre.id} className="list-inline-item">
                                <Link href={`/genre/${genre.slug}`} className="btn btn-outline-light btn-sm">
                                  {genre.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Sidebar for Image/Gallery */}
              <div className="col-md-4">
                <div data-sticky data-margin-top="80" data-sticky-for="992">
                  <div className="card shadow">
                    {series?.image && (
                      <img src={series.image.url} alt={series.image.alt} className="card-img-top" />
                    )}
                  </div>

                  {Array.isArray(series?.image_gallery) && series.image_gallery.length > 0 && (
                    <div className="card bg-light mb-4 mt-3">
                      <div className="card-header bg-transparent border-bottom">
                        <h4 className="mb-0">Image Gallery</h4>
                      </div>
                      <div className="card-body">
                        <div className="row">
                          {series.image_gallery.map((img, idx) => (
                            <div key={idx} className="col-4 mb-3">
                              <a data-glightbox data-gallery="gallery" href={img.full || img.url}>
                                <img src={img.url} alt={img.alt} className="img-fluid" />
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="card bg-light p-0 pb-0 mb-4">
              <div className="py-0">
                <ul className="nav nav-pills nav-pills-bg-soft px-3" role="tablist">
                  <li className="nav-item me-2 me-sm-4" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'desc' ? 'active' : ''}`}
                      onClick={() => setActiveTab('desc')}
                      type="button"
                    >
                      <i className="fa-solid fa-file-lines"></i> Description
                    </button>
                  </li>
                  <li className="nav-item me-2 me-sm-4" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'chap' ? 'active' : ''}`}
                      onClick={() => setActiveTab('chap')}
                      type="button"
                    >
                      <i className="fa-solid fa-clipboard-list"></i> Latest Release
                    </button>
                  </li>
                  <li className="nav-item me-2 me-sm-4" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'img' ? 'active' : ''}`}
                      onClick={() => setActiveTab('img')}
                      type="button"
                    >
                      <i className="fa-solid fa-camera"></i> Images
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            {/* Tab Content */}
            <div className="tab-content" id="series-tab-content">
              {activeTab === 'desc' && (
                <div className="tab-pane fade show active">
                  <div className="card bg-transparent mb-4">
                    <div className="card-header bg-transparent border-bottom px-0 pt-0">
                      <h4 className="mb-0">Description</h4>
                    </div>
                    <div className="card-body px-0 pb-0">
                      <p>{series.description}</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'chap' && (
                <div className="tab-pane fade show active">
                  <ChapterTable chapters={currentChapters} mode="series" />
                  {totalPages > 1 && (
                    <div className="d-flex justify-content-center align-items-center mt-3">
                      <button
                        onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
                        disabled={currentPage === 1}
                        className="btn btn-outline-secondary me-2"
                      >
                        &laquo;
                      </button>
                      <span>
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="btn btn-outline-secondary ms-2"
                      >
                        &raquo;
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'img' && (
                <div className="tab-pane fade show active">
                  <div className="card bg-transparent">
                    <div className="card-header bg-transparent border-bottom px-0 pt-0">
                      <h4 className="mb-0">Image Gallery</h4>
                    </div>
                    <div className="card-body px-0 pb-0">
                      <div className="row">
                        {Array.isArray(series?.image_gallery) &&
                          series.image_gallery.map((img, idx) => (
                            <div key={idx} className="col-md-4 mb-3">
                              <a data-glightbox data-gallery="gallery" href={img.full || img.url}>
                                <div className="card overflow-hidden">
                                  <img src={img.url} alt={img.alt} className="card-img" />
                                  <div className="overlay d-flex align-items-center justify-content-center">
                                    <i className="bi bi-fullscreen fs-6 text-white"></i>
                                  </div>
                                </div>
                              </a>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Reviews list (ABOVE the editor) */}
            <div className="card bg-transparent mb-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                <h4 className="mb-0">Reviews</h4>
                <div className="d-flex align-items-center gap-2">
                  <span className="text-muted">Sort by:</span>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: 160 }}
                    value={sort || 'date'}
                    onChange={(e) => onChangeSort(e.target.value)}
                  >
                    <option value="date">Date (newest)</option>
                    <option value="likes">Likes</option>
                  </select>
                </div>
              </div>

              {/* List first */}
              {(!reviews || reviews.length === 0) ? (
                <div className="alert alert-light">No reviews yet.</div>
              ) : (
                reviews.map((r) => (
                  <ReviewItem
                    key={r.id}
                    review={r}
                    canEdit={!!authUser && authUser.id === r.user_id}
                  />
                ))
              )}

              {/* NU-style banner + editor (hidden if already reviewed) */}
              <div className="mt-4 p-3 border rounded">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <strong>
                    Part 1.) Rate {series.series_name || series.title}{' '}
                    {myReview ? (
                      <span className="text-muted">(Your rating: {myReview.rating})</span>
                    ) : (
                      <span className="text-muted">(click below to vote)</span>
                    )}
                  </strong>
                </div>

                {authUser ? (
                  myReview ? (
                    <div className="alert alert-light d-flex align-items-center justify-content-between">
                      <div>
                        You’ve already reviewed this title.&nbsp;
                        <a
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            const btn = document.querySelector(
                              `#review-${myReview.id} .js-edit-btn`
                            );
                            if (btn) btn.click();
                          }}
                        >
                          Please edit your existing review.
                        </a>
                      </div>
                      <div className="d-none d-md-block">
                        <StarRating value={myReview.rating} readOnly />
                      </div>
                    </div>
                  ) : (
                    <ReviewForm seriesId={series.id} />
                  )
                ) : (
                  <div className="alert alert-light">
                    <i className="bi bi-info-circle me-2"></i>
                    <a href="/login">Log in</a> to rate or post a review.
                  </div>
                )}
              </div>
            </div>

          </div>

          <OffcanvasSidebar />
        </div>
      </div>
    </Layout>
  );
}
