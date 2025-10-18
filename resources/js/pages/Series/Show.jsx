// resources/js/pages/Series/Show.jsx
import React, { useMemo, useState } from 'react';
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
  const { series, userPivotStatus, sort } = props;
  const authUser = props?.auth?.user || null;
  const canModerate = !!props?.canModerate;

  const [activeTab, setActiveTab] = useState('desc');
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // current URL for redirect after login/register
  const here = (typeof window !== 'undefined')
    ? (window.location.pathname + window.location.search)
    : '/';

  const totalPages = Math.ceil(series?.chapters?.length / itemsPerPage) || 1;
  const currentChapters = Array.isArray(series?.chapters)
    ? series.chapters.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
    : [];

  // Average rating shown in the header
  const displayAvg = Number.isFinite(series?.avg_rating)
    ? Number(series.avg_rating)
    : (series?.rating && !isNaN(series.rating) ? Number(series.rating) : 0);

  // Normalize reviews from props.reviews (paginated) or series.reviews (array)
  const reviewsPaginated = props.reviews && typeof props.reviews === 'object' ? props.reviews : null;
  const reviewList = useMemo(() => {
    if (reviewsPaginated?.data && Array.isArray(reviewsPaginated.data)) return reviewsPaginated.data;
    if (Array.isArray(series?.reviews)) return series.reviews;
    return [];
  }, [reviewsPaginated, series?.reviews]);

  // Current user's review (for banner & to hide form)
  const myReview = useMemo(() => {
    if (!authUser) return null;
    return reviewList.find(r => r.user_id === authUser.id) || null;
  }, [authUser, reviewList]);

  // Keep ?sort when changing sort or page
  const onChangeSort = (val) => {
    router.get(
      window.location.pathname,
      { sort: val, page: reviewsPaginated?.current_page || 1 },
      { preserveScroll: true, preserveState: true, replace: true }
    );
  };

  const goToReviewPage = (pageNum) => {
    if (!pageNum) return;
    router.get(
      window.location.pathname,
      { sort: sort || 'date', page: pageNum },
      { preserveScroll: true, preserveState: true }
    );
  };

  const currentReviewPage = reviewsPaginated?.current_page || 1;
  const lastReviewPage = reviewsPaginated?.last_page || 1;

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
                        {/* Read-only stars + numeric average */}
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
                    {series?.image_url && (
                      <img
                        src={series.image_url}
                        alt={series.series_name || series.title}
                        className="card-img-top"
                      />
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
                  <ChapterTable chapters={currentChapters} mode="series" compact />
                  {totalPages > 1 && (
                    <div className="d-flex justify-content-center align-items-center mt-3">
                      <button
                        onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
                        disabled={currentPage === 1}
                        className="btn btn-outline-secondary me-2"
                      >
                        &laquo;
                      </button>
                      <span>Page {currentPage} of {totalPages}</span>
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

            {/* Reviews block */}
            <div className="card bg-transparent mb-4">
              <div className="card-header bg-transparent border-bottom px-0 pt-0 d-flex flex-wrap justify-content-between align-items-center">
                <h4 className="mb-0">
                  Leave a Review{' '}
                  <Link
                    href="/review-guidelines"
                    className="text-decoration-underline"
                    preserveScroll
                  >
                    (Guidelines)
                  </Link>
                </h4>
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

              <div className="card-body px-0">
                {/* Reviews list */}
                {reviewList.length === 0 ? (
                  <div className="alert alert-light">No reviews yet.</div>
                ) : (
                  reviewList.map((r) => (
                    <ReviewItem
                      key={r.id}
                      review={r}
                      canEdit={!!authUser && authUser.id === r.user_id}
                      canModerate={canModerate}
                    />
                  ))
                )}

                {/* Pagination (if paginated) */}
                {reviewsPaginated && lastReviewPage > 1 && (
                  <div className="d-flex justify-content-center align-items-center gap-2 mt-3">
                    <button
                      className="btn btn-outline-secondary btn-sm"
                      disabled={currentReviewPage <= 1}
                      onClick={() => goToReviewPage(currentReviewPage - 1)}
                    >
                      &laquo; Prev
                    </button>
                    <span className="small">
                      Page {currentReviewPage} of {lastReviewPage}
                    </span>
                    <button
                      className="btn btn-outline-secondary btn-sm"
                      disabled={currentReviewPage >= lastReviewPage}
                      onClick={() => goToReviewPage(currentReviewPage + 1)}
                    >
                      Next &raquo;
                    </button>
                  </div>
                )}

                {/* --- AUTH USER SECTION MOVED BELOW REVIEWS & PAGINATION --- */}

                {/* If user already has a review, show the banner + edit shortcut */}
                {authUser && myReview && (
                  <div className="alert alert-info d-flex flex-wrap justify-content-between align-items-center mt-3">
                    <div className="me-2">
                      <strong>{series.series_name || series.title}</strong>
                      <span className="ms-2 text-muted">
                        (Your Rating: {myReview.rating})
                      </span>
                      <div className="small mt-1">
                        You&apos;ve already reviewed this title. Please edit your existing review.
                      </div>
                    </div>
                    <div>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent('ok-edit-review', { detail: { id: myReview.id } })
                          )
                        }
                      >
                        Edit my review
                      </button>
                    </div>
                  </div>
                )}

                {/* If user has NOT reviewed yet, show the TinyMCE form */}
                {authUser && !myReview && (
                  <div className="mt-3">
                    <strong>Rate {series.series_name || series.title} (click below to vote)</strong>
                    <div className="mt-2">
                      <ReviewForm seriesId={series.id} />
                    </div>
                  </div>
                )}

                {/* NOT LOGGED IN notice — BELOW reviews & pagination */}
                {!authUser && (
                  <div className="alert alert-light py-2 my-3">
                    <i className="bi bi-info-circle me-2"></i>
                    You must be{' '}
                    <Link href={`/login?redirect=${encodeURIComponent(here)}`} preserveScroll>
                      logged in
                    </Link>{' '}
                    to rate and post a review.{' '}
                    <Link href={`/register?redirect=${encodeURIComponent(here)}`} preserveScroll>
                      Register
                    </Link>{' '}
                    an account to get started.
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
