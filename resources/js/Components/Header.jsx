import React, { useEffect, useMemo, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import * as bootstrap from 'bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSignInAlt } from '@fortawesome/free-solid-svg-icons';
import { useTheme } from '@/hooks/useTheme'; // your custom hook

export default function Header() {
  const { props } = usePage();
  const user = props.auth?.user || null;

  // THEME LOGIC
  const { theme, setTheme } = useTheme();
  const [animationClass, setAnimationClass] = useState('');

  // If theme=auto, check prefers-color-scheme to decide effective
  const effectiveTheme = useMemo(() => {
    if (theme === 'auto') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return theme;
  }, [theme]);

  // On mount, initialize Bootstrap tooltips
  useEffect(() => {
    const tooltipTriggerList = Array.from(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.forEach((el) => {
      new bootstrap.Tooltip(el);
    });
  }, []);

  // We want to cycle: auto -> light -> dark -> auto ...
  const themeOrder = ['auto', 'light', 'dark'];
  function cycleTheme() {
    const currentIndex = themeOrder.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themeOrder.length;
    const nextTheme = themeOrder[nextIndex];

    // Add animation classes for sunrise / moon-fall
    if (nextTheme === 'light') {
      setAnimationClass('sun-rise');
    } else if (nextTheme === 'dark') {
      setAnimationClass('moon-fall');
    } else {
      // nextTheme === 'auto'
      setAnimationClass('');
    }

    localStorage.setItem('theme', nextTheme);
    setTheme(nextTheme);
  }

  return (
    <header className="navbar-light header-sticky">
      <nav className="navbar navbar-expand-xl">
        <div className="container">
          {/* Logo: Conditionally display the light or dark logo */}
          <Link className="navbar-brand" href={route('Home')}>
            {effectiveTheme === 'light' ? (
              <img
                className={`navbar-brand-item ${animationClass}`}
                src="/images/logo.png"
                alt="logo"
              />
            ) : effectiveTheme === 'dark' ? (
              <img
                className={`navbar-brand-item ${animationClass}`}
                src="/images/logo-light.png"
                alt="logo"
              />
            ) : (
              // If auto => default to same as 'light' or show a special if you want
              <img
                className={`navbar-brand-item ${animationClass}`}
                src="/images/logo.png"
                alt="logo"
              />
            )}
          </Link>

          {/* Navbar toggler */}
          <button
            className="navbar-toggler ms-auto ms-sm-0 p-0 p-sm-2"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarCollapse"
            aria-controls="navbarCollapse"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-animation">
              <span></span>
              <span></span>
              <span></span>
            </span>
            <span className="d-none d-sm-inline-block small">Menu</span>
          </button>

          {/* Navbar links */}
          <div className="navbar-collapse collapse" id="navbarCollapse">
            <ul className="navbar-nav navbar-nav-scroll me-auto">
              <li className="nav-item dropdown">
                <Link
                  className="nav-link dropdown-toggle"
                  href="/forum"
                  id="pagesMenu"
                  data-bs-toggle="dropdown"
                  aria-haspopup="true"
                  aria-expanded="false"
                >
                  Forum
                </Link>
                <ul className="dropdown-menu" aria-labelledby="pagesMenu">
                  <li>
                    <Link className="dropdown-item" href="/forum">
                      Forum
                    </Link>
                  </li>
                </ul>
              </li>

              <li className="nav-item">
                <Link className="nav-link" href={route('portal.index')}>
                  Translation Group Portal
                </Link>
              </li>
            </ul>

            <ul className="nav flex-row align-items-center list-unstyled ms-xl-auto">
              {user ? (
                <li className="nav-item ms-2 d-sm-block">
                  <div className="d-flex align-items-center">
                    {/* User Avatar (not part of the dropdown) */}
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="rounded-circle"
                        style={{ width: '32px', height: '32px', marginRight: '8px' }}
                      />
                    ) : (
                      <img
                        src="/images/default-avatar.png"
                        alt="default avatar"
                        className="rounded-circle"
                        style={{ width: '32px', height: '32px', marginRight: '8px' }}
                      />
                    )}

                    {/* Username dropdown */}
                    <div className="dropdown">
                      <button
                        className="btn btn-sm btn-outline-secondary dropdown-toggle"
                        type="button"
                        id="userDropdown"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                      >
                        {user.name}
                      </button>
                      <ul className="dropdown-menu" aria-labelledby="userDropdown">
                        <li>
                          <Link
                            className="dropdown-item"
                            href={route('user.show', { user: user.id, slug: user.slug })}
                          >
                            Public Profile
                          </Link>
                        </li>
                        <li>
                          <Link className="dropdown-item" href={route('profile.edit')}>
                            Account Settings
                          </Link>
                        </li>
                        <li>
                          <hr className="dropdown-divider" />
                        </li>
                        <li>
                          <Link
                            className="dropdown-item"
                            href={route('logout')}
                            method="post"
                            as="button"
                          >
                            Logout
                          </Link>
                        </li>
                      </ul>
                    </div>
                  </div>
                </li>
              ) : (
                // Not logged in -> Show login link
                <li className="nav-item ms-2 d-sm-block">
                  <Link href={route('login', { redirect: window.location.href })} className="login-link">
                    <div className="login-icon-container">
                      {/* Default icon */}
                      <FontAwesomeIcon
                        icon={faSignInAlt}
                        className="login-icon-default"
                        style={{ fontSize: '1.25rem' }}
                      />
                      {/* Hover icon (SVG) */}
                      <svg
                        aria-hidden="true"
                        focusable="false"
                        data-prefix="far"
                        data-icon="person-to-portal"
                        className="login-icon-hover"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 512 512"
                        style={{ width: '1.25rem', height: '1.25rem' }}
                      >
                        <path
                          fill="currentColor"
                          d="M272 96a48 48 0 1 0 0-96 48 48 0 1 0 0 96zm-90.7 12.6c-14-3.5-28.7-3.5-42.7 0l-1.8 .5
                          c-13.3 3.3-25.6 9.7-35.9 18.6L56.4 165.8c-10.1 8.6-11.2 23.8-2.6 33.8s23.8 11.2 33.8 2.6l44.5-38.2
                          c4.7-4 10.3-6.9 16.3-8.4l1.8-.5c6.4-1.6 13-1.6 19.4 0l8.6 2.1-32.7 98c-8.5 25.5 2.3 53.4 25.7 66.5l88 49.5
                          L225.1 480.8c-4 12.7 3.1 26.1 15.7 30.1s26.1-3.1 30.1-15.8L307 379.5c5.6-18-2.1-37.5-18.6-46.8l-32.1-18
                          28.1-84.4 5.6 18.2c7.2 23.5 28.9 39.5 53.5 39.5l8.4 0 16.5 0 23.5 0c13.3 0 24-10.7 24-24s-10.7-24-24-24
                          l-23.9 0c1.2-82.9 11.4-134.5 24.1-164c12.4-28.7 22.4-28.1 23.7-28l.1 0 .1 0c1.3-.1 11.3-.7 23.7 28
                          c13.5 31.4 24.2 87.7 24.2 180s-10.7 148.6-24.2 180c-12.4 28.7-22.4 28.1-23.7 28l-.1 0-.1 0
                          c-1.3 .1-11.3 .7-23.7-28c-10.1-23.4-18.6-60.5-22.2-116l-18 0-30.1 0c8.8 140.7 47.6 192 94.1 192
                          c53 0 96-66.6 96-256S469 0 416 0c-46.2 0-84.8 50.6-93.9 189.1l-5.8-18.9c-5.8-18.7-20.9-33.1-39.9-37.9
                          l-95-23.7zm70.8 67.2l-38.3 115-19-10.7c-3.3-1.9-4.9-5.9-3.7-9.5L225 169l27.1 6.8zM122.5 317.1
                          L103.4 368 24 368c-13.3 0-24 10.7-24 24s10.7 24 24 24l84.9 0c16.7 0 31.6-10.3 37.4-25.9l14.1-37.6
                          -4.9-2.8c-14.1-8-25.4-19.3-33-32.6z"
                        />
                      </svg>
                    </div>
                  </Link>
                </li>
              )}

              {/* Search Dropdown */}
              <li className="nav-item dropdown nav-search me-2">
                <a
                  className="nav-link mb-0 py-0"
                  role="button"
                  href="#"
                  id="navSearch"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                  data-bs-auto-close="outside"
                  data-bs-display="static"
                >
                  <i className="bi bi-search fs-5"></i>
                </a>
                <div
                  className="dropdown-menu dropdown-menu-end shadow rounded p-2"
                  aria-labelledby="navSearch"
                >
                  <div className="ab_title">Search</div>
                  <form
                    className="input-group asearch"
                    id="ajax-search-form"
                    action="/search"
                    method="get"
                    autoComplete="off"
                  >
                    <input
                      type="text"
                      name="s"
                      placeholder="Search ..."
                      id="keyword"
                      className="oksearchseries form-control border-primary"
                    />
                    <span
                      className="search_menu_right btn btn-primary m-0"
                      id="mybtn"
                    >
                      <i className="fa fa-search"></i>
                    </span>
                    <div className="w-search-submit">
                      <div className="search_type">
                        <span style={{ paddingRight: '36px' }}>
                          <input
                            type="radio"
                            name="post_type"
                            value="anime"
                            defaultChecked
                          />{' '}
                          Anime
                        </span>
                        <span style={{ paddingRight: '36px' }}>
                          <input type="radio" name="post_type" value="manga" />{' '}
                          Manga
                        </span>
                        <span style={{ paddingRight: '36px' }}>
                          <input type="radio" name="post_type" value="novel" />{' '}
                          Novel
                        </span>
                        <span style={{ paddingRight: '36px' }}>
                          <input type="radio" name="post_type" value="drama" />{' '}
                          Drama
                        </span>
                        <span style={{ paddingRight: '36px' }}>
                          <input type="radio" name="post_type" value="group" />{' '}
                          Group
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          position: 'relative',
                          top: '5px',
                          display: 'inline',
                          float: 'right',
                        }}
                      >
                        <a href="/series-finder">Series Finder</a>
                      </div>
                    </div>
                  </form>
                  <div
                    className="search_result"
                    id="datafetch"
                    style={{ display: 'none' }}
                  >
                    {/* Search results will be displayed here */}
                  </div>
                </div>
              </li>

              {/* Single Theme Toggle Button (cycles auto/light/dark) */}
              <li className="nav-item dropdown ms-3">
                <button
                  type="button"
                  className="btn btn-link nav-link text-primary-hover mb-0 p-0"
                  onClick={cycleTheme}
                  data-bs-toggle="tooltip"
                  data-bs-placement="top"
                  data-bs-title="Toggle Theme"
                >
                  {effectiveTheme === 'light' ? (
                    // LIGHT = SUN
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      className={`bi bi-sun fa-fw mode-switch ${animationClass}`}
                      viewBox="0 0 16 16"
                    >
                      <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708" />
                    </svg>
                  ) : effectiveTheme === 'dark' ? (
                    // DARK = MOON
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      className={`bi bi-moon-stars fa-fw mode-switch ${animationClass}`}
                      viewBox="0 0 16 16"
                    >
                      <path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278M4.858 1.311A7.27 7.27 0 0 0 1.025 7.71c0 4.02 3.279 7.276 7.319 7.276a7.32 7.32 0 0 0 5.205-2.162q-.506.063-1.029.063c-4.61 0-8.343-3.714-8.343-8.29 0-1.167.242-2.278.681-3.286" />
                      <path d="M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.73 1.73 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.73 1.73 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.73 1.73 0 0 0 1.097-1.097zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z" />
                    </svg>
                  ) : (
                    // AUTO = Circle-half icon
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      className={`bi bi-circle-half fa-fw mode-switch ${animationClass}`}
                      viewBox="0 0 16 16"
                    >
                      <path d="M8 15A7 7 0 1 0 8 1v14zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16z" />
                    </svg>
                  )}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>
    </header>
  );
}