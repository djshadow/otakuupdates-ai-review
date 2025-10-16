import React, { useState, useRef, useEffect } from "react";
import { Link } from "@inertiajs/react";

/** Data model for the Series Links menu */
const SERIES_LINKS = {
  top: [
    { label: "Random Series", href: "/random-series" },
    { label: "Series Finder", href: "/series-finder" },
  ],
  groups: [
    {
      title: "Series Listing",
      items: [
        { label: "Anime",  href: "/animelisting" },
        { label: "Manga",  href: "/mangalisting" },
        { label: "Novels", href: "/novelslisting" },
        { label: "Drama",  href: "/dramalisting" },
      ],
    },
    {
      title: "Series Ranking",
      items: [
        { label: "Anime Ranking",  href: "/anime-ranking" },
        { label: "Manga Ranking",  href: "/manga-ranking" },
        { label: "Novels Ranking", href: "/novels-ranking" },
        { label: "Dramas Ranking", href: "/dramas-ranking" },
      ],
    },
    {
      title: "Latest Series",
      items: [
        { label: "Latest Anime",  href: "/latest-anime" },
        { label: "Latest Manga",  href: "/latest-manga" },
        { label: "Latest Novels", href: "/latest-novels" },
        { label: "Latest Drama",  href: "/latest-drama" },
      ],
    },
    {
      title: "Recommendations",
      items: [
        { label: "Anime Recommendations",  href: "/anime-recommendations" },
        { label: "Manga Recommendations",  href: "/manga-recommendations" },
        { label: "Novels Recommendations", href: "/novels-recommendations" },
        { label: "Drama Recommendations",  href: "/drama-recommendations" },
      ],
    },
  ],
};

/** Accessible, hover/click dropdown for your navbar */
export default function SeriesLinksMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const onDoc = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
    };
  }, []);

  return (
    <li
      className={`nav-item dropdown ${open ? "show" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      ref={wrapRef}
    >
      <button
        className="nav-link dropdown-toggle btn btn-link p-0 border-0"
        type="button"
        aria-expanded={open ? "true" : "false"}
        onClick={() => setOpen((v) => !v)}
      >
        Series Links
      </button>

      <div
        className={`dropdown-menu p-3 ${open ? "show" : ""}`}
        style={{
          minWidth: 640,
          maxWidth: 920,
          borderRadius: 12,
        }}
      >
        {/* Top quick links */}
        <div className="d-flex flex-wrap gap-2 mb-3">
          {SERIES_LINKS.top.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="btn btn-sm btn-primary"
              onClick={() => setOpen(false)}
            >
              {t.label}
            </Link>
          ))}
        </div>

        <hr className="my-2" />

        {/* Two-column grid of groups */}
        <div
          className="row g-3"
          style={{ minWidth: 0 }}
          role="menu"
          aria-label="Series Links submenu"
        >
          {SERIES_LINKS.groups.map((g) => (
            <div className="col-12 col-md-6" key={g.title}>
              <div className="fw-semibold text-uppercase small text-muted mb-1">
                {g.title}
              </div>
              <ul className="list-unstyled mb-0">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className="dropdown-item px-0 py-1"
                      onClick={() => setOpen(false)}
                    >
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </li>
  );
}
