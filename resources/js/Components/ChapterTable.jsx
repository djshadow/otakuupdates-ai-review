// resources/js/Components/ChapterTable.jsx
import React from "react";
import { Link } from "@inertiajs/react";

export default function ChapterTable({
  chapters = [],
  mode = "group",        // "group" | "series" | "home"
  showDate = true,
  compact = false,       // series: show compact release code
  maxTitle,              // optional max chars when not compact
}) {
  /* ------------ helpers ------------ */
  const ellipsize = (s, n = 64) => {
    if (!s) return "—";
    const str = String(s);
    return str.length > n ? str.slice(0, n - 1) + "…" : str;
  };

  const dateText = (d) => (d ? new Date(d).toLocaleDateString() : "—");

  // Build /extok/{hash or id} (fallback to raw url)
  const extokHref = (ch) => {
    const code = ch?.url_hash || ch?.id;
    if (code) return `/extok/${code}`;
    return ch?.url || "#";
  };

  // Compact release label:
  // - prefer release_label/code if present
  // - if only a number, prefix with "c"
  // - keep existing tokens like c###, vXcY, ep###
  const releaseCode = (ch) => {
    const label = ch?.release_label || ch?.code || ch?.release || null;
    if (label) return String(label).trim();

    const raw = ch?.chapter_number || ch?.episode || ch?.volume_chapter || ch?.title || "";
    const rawStr = String(raw).trim();
    if (!rawStr) return "—";

    const tokenish = /(?:^|[^a-z])(v\d+\s*)?c\d+|ep\d+/i.test(rawStr);
    if (tokenish) return rawStr;

    const num = rawStr.match(/\d+/)?.[0];
    return num ? `c${num}` : rawStr;
  };

  /* ------------ rows per mode ------------ */
  const renderRow = (ch) => {
    const series = ch?.series || ch?.release?.series || null;
    const group  = ch?.group  || ch?.release?.group  || null;

    if (mode === "series") {
      // Date | Group | Release
      const fullTitle = ch?.title || ch?.release_title || "";
      const mainText = compact
        ? releaseCode(ch) || (fullTitle ? ellipsize(fullTitle, maxTitle || 48) : "—")
        : fullTitle
        ? ellipsize(fullTitle, maxTitle || 72)
        : releaseCode(ch) || "—";

      return (
        <tr key={ch.id || `${ch.series_id}:${ch.group_id}:${ch.date}:${ch.title}`}>
          {showDate && <td className="text-muted">{dateText(ch?.date)}</td>}
          <td>
            {group?.slug ? (
              <Link href={`/group/${group.slug}`} className="ou-link">
                {ellipsize(group?.name || "—", 36)}
              </Link>
            ) : (
              <span>{ellipsize(group?.name || "—", 36)}</span>
            )}
          </td>
          <td className="text-end">
            {ch?.url ? (
              <a
                href={extokHref(ch)}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="ou-link"
              >
                {mainText}
              </a>
            ) : (
              <span>{mainText}</span>
            )}
          </td>
        </tr>
      );
    }

    if (mode === "home") {
      // Title | Release | Group  (always 3 columns)
      return (
        <tr key={ch.id || `${ch.series_id}:${ch.group_id}:${ch.date}:${ch.title}`}>
          <td>
            {series?.slug ? (
              <Link href={`/series/${series.slug}`} className="ou-link">
                {ellipsize(series?.title, 56)}
              </Link>
            ) : (
              ellipsize(series?.title || "—", 56)
            )}
          </td>
          <td>
            {ch?.url ? (
              <a
                href={extokHref(ch)}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="ou-link"
              >
                {releaseCode(ch)}
              </a>
            ) : (
              <span>{releaseCode(ch)}</span>
            )}
          </td>
          <td className="text-end">
            {group?.slug ? (
              <Link href={`/group/${group.slug}`} className="ou-link">
                {ellipsize(group?.name || "—", 36)}
              </Link>
            ) : (
              <span>{ellipsize(group?.name || "—", 36)}</span>
            )}
          </td>
        </tr>
      );
    }

    // mode === "group"
    // Date | Series | Release
    return (
      <tr key={ch.id || `${ch.series_id}:${ch.group_id}:${ch.date}:${ch.title}`}>
        {showDate && <td className="text-muted">{dateText(ch?.date)}</td>}
        <td>
          {series?.slug ? (
            <Link href={`/series/${series.slug}`} className="ou-link">
              {ellipsize(series?.title, 76)}
            </Link>
          ) : (
            ellipsize(series?.title || "—", 76)
          )}
        </td>
        <td className="text-end">
          {ch?.url ? (
            <a
              href={extokHref(ch)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="ou-link"
            >
              {releaseCode(ch)}
            </a>
          ) : (
            <span>{releaseCode(ch)}</span>
          )}
        </td>
      </tr>
    );
  };

  /* ------------ headers per mode ------------ */
  const renderHead = () => {
    if (mode === "series") {
      return (
        <tr>
          {showDate && <th style={{ width: "14rem" }}>Date</th>}
          <th>Group</th>
          <th className="text-end">Release</th>
        </tr>
      );
    }
    if (mode === "home") {
      return (
        <tr>
          <th>Title</th>
          <th>Release</th>
          <th className="text-end">Group</th>
        </tr>
      );
    }
    // group
    return (
      <tr>
        {showDate && <th style={{ width: "14rem" }}>Date</th>}
        <th>Series</th>
        <th className="text-end">Release</th>
      </tr>
    );
  };

  return (
    <div className="table-responsive">
      <table className="table align-middle mb-0 ou-chapter-table">
        <thead>{renderHead()}</thead>
        <tbody>
          {(!chapters || chapters.length === 0) ? (
            <tr>
              <td colSpan={mode === "home" ? 3 : (showDate ? 3 : 2)}>
                <div className="alert alert-light mb-0">No releases found.</div>
              </td>
            </tr>
          ) : (
            chapters.map(renderRow)
          )}
        </tbody>
      </table>

      <style>{`
        .ou-link { text-decoration: none; }
        .ou-chapter-table thead th {
          background:#163346; color:#fff;
        }
        .ou-chapter-table thead tr th:first-child { border-top-left-radius:.6rem; }
        .ou-chapter-table thead tr th:last-child  { border-top-right-radius:.6rem; }
        .ou-chapter-table td { border-top:1px solid #e9ecef; }
      `}</style>
    </div>
  );
}
