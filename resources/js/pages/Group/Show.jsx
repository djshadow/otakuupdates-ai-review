// resources/js/Pages/Group/Show.jsx
import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';
import ChapterTable from '@/Components/ChapterTable';

function formatDate(dateString) {
  const d = new Date(dateString);
  return d.toLocaleDateString();
}

export default function Show({ Group }) {
  const {
    followers = [],
    series = [],
    releases = [],
    is_following: initialFollowing = false,
    user_can_follow = false,
  } = Group;

  const { auth } = usePage().props;
  const currentUser = auth?.user;

  const maxAvatars = 3;
  const [followersState, setFollowersState] = useState(followers);
  const displayedFollowers = followersState.slice(0, maxAvatars);
  const extraFollowers = Math.max(0, followersState.length - maxAvatars);

  const [isFollowing, setIsFollowing] = useState(initialFollowing);

  const toggleFollow = () => {
    if (currentUser) {
      if (!isFollowing) {
        setIsFollowing(true);
        if (!followersState.find((f) => f.id === currentUser.id)) {
          setFollowersState([...followersState, currentUser]);
        }
      } else {
        setIsFollowing(false);
        setFollowersState(followersState.filter((f) => f.id !== currentUser.id));
      }
    }
    axios
      .post(route('group.toggleFollow', Group.slug))
      .then((response) => {
        const newState = response.data.is_following;
        setIsFollowing(newState);
        if (currentUser) {
          if (newState) {
            if (!followersState.find((f) => f.id === currentUser.id)) {
              setFollowersState([...followersState, currentUser]);
            }
          } else {
            setFollowersState(followersState.filter((f) => f.id !== currentUser.id));
          }
        }
      })
      .catch((error) => {
        console.error(error);
      });
  };

  // Pagination for chapters (releases)
  const itemsPerPage = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(releases.length / itemsPerPage);
  const currentReleases = releases.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSeriesChange = (e) => {
    const url = e.target.value;
    if (url !== '---') {
      router.visit(url);
    }
  };

  return (
    <Layout>
      <Head title={Group.name || Group.title} />
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb breadcrumb-dots justify-content-center">
          <li className="breadcrumb-item">
            <Link href="/"><i className="bi bi-house me-1"></i> Home</Link>
          </li>
          <li className="breadcrumb-item">
            <Link href={route('group.index')}>Groups</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {Group.name || Group.title}
          </li>
        </ol>
      </nav>

      <section className="pt-0">
        <div className="container" data-sticky-contaianer>
          <div className="row g-4 g-sm-5">
            <div className="col-lg-9 col-xl-9">
              <div className="mb-6">
                <div className="card-slide__info">
                  <div className="card-slide__row">
                    <div className="card-slide__left">
                      <h3 className="card-slide__title text-3xl font-bold">
                        {Group.name || Group.title}
                      </h3>
                      <div className="card-slide__data d-flex align-items-center mt-2">
                        <small className="me-2">Followed by</small>
                        <div className="d-flex">
                          {displayedFollowers.map((follower) => (
                            <Link key={follower.id} href={route('users.show', follower.id)} title={follower.name}>
                              <img
                                src={follower.avatar}
                                alt={follower.name}
                                className="circle-avatar__img rounded-circle"
                                style={{ width: '40px', height: '40px', objectFit: 'cover' }}
                              />
                            </Link>
                          ))}
                          {extraFollowers > 0 && (
                            <div className="d-flex align-items-center justify-content-center rounded-circle bg-secondary text-white"
                              style={{ width: '40px', height: '40px', fontSize: '0.8rem' }}>
                              +{extraFollowers}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="card-slide__follow">
                      <div className="follow-group">
                        {user_can_follow ? (
                          <button onClick={toggleFollow} className="btn btn-outline-primary btn-sm">
                            {isFollowing ? (
                              <>
                                <i className="fa fa-minus me-1"></i>Unfollow
                              </>
                            ) : (
                              <>
                                <i className="fa fa-plus me-1"></i>Follow
                              </>
                            )}
                          </button>
                        ) : (
                          <p>
                            Please <Link href={route('login')}>log in</Link> to follow this group.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="row g-4 mt-6">
                  <table className="table table-bordered w-100">
                    <thead>
                      <tr className="tbl_sort">
                        <th className="header" style={{ width: '30%', paddingLeft: '5px' }}>Group Info</th>
                        <th className="header" style={{ width: '70%' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-top">
                        <td className="px-4 py-2 font-weight-bold" style={{ paddingLeft: '5px' }}>
                          Group Name
                        </td>
                        <td className="px-4 py-2" style={{ paddingLeft: '5px' }}>
                          {Group.name || Group.title}
                        </td>
                      </tr>
                      <tr className="border-top">
                        <td className="px-4 py-2 font-weight-bold" style={{ paddingLeft: '5px' }}>
                          URL
                        </td>
                        <td className="px-4 py-2" style={{ paddingLeft: '5px' }}>
                          {Group.website ? (
                            <a href={Group.website} target="_blank" rel="nofollow" className="text-primary">
                              Link
                            </a>
                          ) : (
                            'N/A'
                          )}
                        </td>
                      </tr>
                      <tr className="border-top">
                        <td className="px-4 py-2 font-weight-bold" style={{ paddingLeft: '5px' }}>
                          Series ({series.length})
                        </td>
                        <td className="px-4 py-2" style={{ paddingLeft: '5px' }}>
                          {series.length > 0 ? (
                            <select className="form-select" onChange={handleSeriesChange}>
                              <option>---</option>
                              {series.map((s) => (
                                <option key={s.id} value={s.url}>
                                  {s.title}
                                </option>
                              ))}
                            </select>
                          ) : (
                            'No Series'
                          )}
                        </td>
                      </tr>
                      <tr className="border-top">
                        <td className="px-4 py-2 font-weight-bold" style={{ paddingLeft: '5px' }}>
                          Releases
                        </td>
                        <td className="px-4 py-2" style={{ paddingLeft: '5px' }}>
                          {Group.total_releases || releases.length}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="row g-4">
                <h2 className="h4 mb-4">Releases</h2>
                <ChapterTable chapters={currentReleases} mode="group" />
                {totalPages > 1 && (
                  <div className="d-flex justify-content-center align-items-center mt-3">
                    <button onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))} disabled={currentPage === 1} className="btn btn-outline-secondary me-2">
                      &laquo;
                    </button>
                    <span>
                      Page {currentPage} of {totalPages}
                    </span>
                    <button onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))} disabled={currentPage === totalPages} className="btn btn-outline-secondary ms-2">
                      &raquo;
                    </button>
                  </div>
                )}
              </div>
            </div>


              <OffcanvasSidebar />

          </div>
        </div>
      </section>
    </Layout>
  );
}
