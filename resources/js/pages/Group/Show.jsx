import React, { useState, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';
import ChapterTable from '@/Components/ChapterTable';

// Safe route helpers
const hasRoute = (name) => {
  try { return typeof route === 'function' && route().has(name); } catch { return false; }
};
const hrefGroupsIndex = () => (hasRoute('groups.index') ? route('groups.index') : '/groups');
const hrefUserShow = (id, slug) =>
  hasRoute('user.show') ? route('user.show', { user: id, slug }) : `/user/${id}`;
const hrefSeriesShow = (slug) =>
  hasRoute('series.show') ? route('series.show', { series: slug }) : `/series/${slug}`;
const hrefGroupToggleFollow = (slug) =>
  hasRoute('group.toggleFollow') ? route('group.toggleFollow', { group: slug }) : `/group/${slug}/follow`;

export default function Show({ Group = {} }) {
  const {
    followers = [],
    series = [],
    releases = [],
    is_following: initialFollowing = false,
    user_can_follow = false,
    slug,
    name,
    title,
    website,
    total_releases,
    avatar,
    image,
    logo,
  } = Group;

  const groupTitle = name || title || 'Group';
  const groupImage = avatar || image || logo || null;

  const { auth } = usePage().props;
  const currentUser = auth?.user || null;

  const [followersState, setFollowersState] = useState(followers);
  const [isFollowing, setIsFollowing] = useState(Boolean(initialFollowing));

  const maxAvatars = 3;
  const displayedFollowers = useMemo(() => followersState.slice(0, maxAvatars), [followersState]);
  const extraFollowers = Math.max(0, followersState.length - maxAvatars);

  const toggleFollow = async () => {
    try {
      // optimistic UI
      if (currentUser) {
        setIsFollowing((v) => !v);
        setFollowersState((list) => {
          const exists = list.find((f) => f.id === currentUser.id);
          if (exists) return list.filter((f) => f.id !== currentUser.id);
          return [...list, currentUser];
        });
      }

      const url = hrefGroupToggleFollow(slug);
      const res = await axios.post(url);
      const newState = !!res?.data?.is_following;

      setIsFollowing(newState);
      if (currentUser) {
        setFollowersState((list) => {
          const exists = list.find((f) => f.id === currentUser.id);
          if (newState && !exists) return [...list, currentUser];
          if (!newState && exists) return list.filter((f) => f.id !== currentUser.id);
          return list;
        });
      }
    } catch (e) {
      // revert optimistic change on error
      setIsFollowing(Boolean(initialFollowing));
      setFollowersState(followers);
      console.error(e);
    }
  };

  // Releases pagination (client-side)
  const pageSize = 20;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil((releases || []).length / pageSize));
  const currentReleases = useMemo(() => {
    const start = (page - 1) * pageSize;
    return (releases || []).slice(start, start + pageSize);
  }, [releases, page]);

  // Series dropdown navigate
  const handleSeriesChange = (e) => {
    const val = e.target.value;
    if (val && val !== '---') router.visit(val);
  };

  // Build option URL for a series entry that might have { url } or only { slug }
  const optionUrlForSeries = (s) => {
    if (!s) return '---';
    if (s.url) return s.url;
    if (s.slug) return hrefSeriesShow(s.slug);
    return '---';
  };

  return (
    <Layout>
      <Head title={groupTitle} />

      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb breadcrumb-dots justify-content-center">
          <li className="breadcrumb-item">
            <Link href="/"><i className="bi bi-house me-1"></i> Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link href={hrefGroupsIndex()}>Groups</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {groupTitle}
          </li>
        </ol>
      </nav>

      <section className="pt-0">
        <div className="container" data-sticky-contaianer>
          <div className="row g-4 g-sm-5">
            {/* Main */}
            <div className="col-lg-9 col-xl-9">

              {/* Header block */}
              <div className="card mb-4">
                <div className="card-body">
                  <div className="d-flex align-items-start">
                    {groupImage ? (
                      <img
                        src={groupImage}
                        alt={groupTitle}
                        className="rounded me-3"
                        style={{ width: 72, height: 72, objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="bg-light rounded me-3" style={{ width: 72, height: 72 }} />
                    )}

                    <div className="flex-grow-1">
                      <div className="d-flex justify-content-between align-items-start">
                        <h1 className="h4 mb-1">{groupTitle}</h1>

                        {user_can_follow ? (
                          <button className="btn btn-outline-primary btn-sm" onClick={toggleFollow}>
                            {isFollowing ? (<><i className="fa fa-minus me-1"></i> Unfollow</>) : (<><i className="fa fa-plus me-1"></i> Follow</>)}
                          </button>
                        ) : (
                          <div className="small text-muted">
                            <Link href={hasRoute('login') ? route('login') : '/login'}>Log in</Link> to follow
                          </div>
                        )}
                      </div>

                      {/* Followers */}
                      <div className="d-flex align-items-center mt-2">
                        <small className="me-2 text-muted">Followed by</small>
                        <div className="d-flex">
                          {displayedFollowers.map((f) => (
                            <Link key={f.id} href={hrefUserShow(f.id, f.slug)} title={f.name} className="me-1">
                              <img
                                src={f.avatar || '/images/default-avatar.png'}
                                alt={f.name}
                                className="rounded-circle"
                                style={{ width: 32, height: 32, objectFit: 'cover' }}
                              />
                            </Link>
                          ))}
                          {extraFollowers > 0 && (
                            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-secondary text-white"
                              style={{ width: 32, height: 32, fontSize: 12 }}>
                              +{extraFollowers}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Info table */}
                  <div className="table-responsive mt-3">
                    <table className="table table-bordered mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: '30%' }}>Group Name</th>
                          <td>{groupTitle}</td>
                        </tr>
                        <tr>
                          <th>URL</th>
                          <td>
                            {website ? (
                              <a href={website} target="_blank" rel="noopener nofollow" className="text-decoration-underline">
                                {website}
                              </a>
                            ) : 'N/A'}
                          </td>
                        </tr>
                        <tr>
                          <th>Series ({series.length || 0})</th>
                          <td>
                            {Array.isArray(series) && series.length ? (
                              <select className="form-select form-select-sm" onChange={handleSeriesChange} defaultValue="---">
                                <option value="---">---</option>
                                {series.map((s) => (
                                  <option key={s.id} value={optionUrlForSeries(s)}>
                                    {s.title}
                                  </option>
                                ))}
                              </select>
                            ) : 'No Series'}
                          </td>
                        </tr>
                        <tr>
                          <th>Releases</th>
                          <td>{total_releases ?? releases.length ?? 0}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Releases list (NU-style latest chapters) */}
              <div>
                <h2 className="h5 mb-3">Latest Releases</h2>

                {Array.isArray(releases) && releases.length ? (
                  <>
                    <ChapterTable chapters={currentReleases} mode="group" />
                    {totalPages > 1 && (
                      <div className="d-flex justify-content-center align-items-center mt-3 gap-2">
                        <button
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          disabled={page === 1}
                        >
                          &laquo;
                        </button>
                        <span className="small text-muted">Page {page} of {totalPages}</span>
                        <button
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          disabled={page === totalPages}
                        >
                          &raquo;
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="alert alert-light">No releases found for this group.</div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />
          </div>
        </div>
      </section>
    </Layout>
  );
}
