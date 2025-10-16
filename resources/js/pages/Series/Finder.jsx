import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, Link, router, usePage } from "@inertiajs/react";
import Layout from "@/Layouts/Layout";

/* ===================== helpers ===================== */
const parseCSV = (s) =>
  (s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const toCSV = (arr) => (arr && arr.length ? arr.join(",") : undefined);

const titleCase = (s) =>
  (s || "")
    .split(/[_-]/g)
    .join(" ")
    .replace(/\b\w/g, (m) => m.toUpperCase());

const saveCollapsed = (v) => {
  try {
    localStorage.setItem("finder.filtersCollapsed", v ? "1" : "0");
  } catch {}
};
const loadCollapsed = () => {
  try {
    return localStorage.getItem("finder.filtersCollapsed") === "1";
  } catch {}
  return false;
};

const listToOptions = (list) =>
  Array.from(new Set(list || [])).map((x) => ({ value: x, label: x }));

/* ===================== NU-style anchored help popover (no overlay) ===================== */
function InfoButton({ title, children }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!open) return;
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("touchstart", onDocClick, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("touchstart", onDocClick);
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <span ref={wrapperRef} className="position-relative d-inline-block align-middle">
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary rounded-circle ms-2 p-0"
        style={{ width: 22, height: 22, lineHeight: "20px", fontWeight: 700 }}
        onClick={() => setOpen((v) => !v)}
        aria-label={`${title} help`}
        title="Help"
      >
        i
      </button>

      {open && (
        <div
          className="position-absolute"
          style={{
            bottom: "calc(100% + 10px)",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 2000,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="bg-white"
            style={{
              border: "1px solid #dee2e6",
              borderRadius: 8,
              boxShadow: "0 0.5rem 1rem rgba(0,0,0,.15)",
              maxWidth: 520,
              minWidth: 280,
            }}
          >
            <div
              className="px-3 py-2"
              style={{
                borderBottom: "1px solid #dee2e6",
                fontSize: "1.1rem",
                fontWeight: 600,
              }}
            >
              {title}
            </div>
            <div className="px-3 py-3">
              <div className="text-secondary">{children}</div>
              <div className="text-end mt-3">
                <button className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                  OK
                </button>
              </div>
            </div>
          </div>

          <div
            aria-hidden
            style={{
              position: "absolute",
              top: "100%",
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "9px solid transparent",
              borderRight: "9px solid transparent",
              borderTop: "9px solid #dee2e6",
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              top: "calc(100% - 1px)",
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "8px solid transparent",
              borderRight: "8px solid transparent",
              borderTop: "8px solid #fff",
            }}
          />
        </div>
      )}
    </span>
  );
}

/* ===================== Tri-state Genre pill ===================== */
function GenrePill({ name, slug, state, onCycle }) {
  let cls = "btn btn-sm rounded-pill me-2 mb-2 ";
  let icon = "◻";
  if (state === "inc") {
    cls += "btn-success";
    icon = "✔";
  } else if (state === "exc") {
    cls += "btn-danger text-decoration-line-through";
    icon = "⛔";
  } else {
    cls += "btn-outline-secondary";
  }
  const tip =
    state === "inc"
      ? "Included (click to exclude)"
      : state === "exc"
      ? "Excluded (click to clear)"
      : "Not selected (click to include)";
  return (
    <button type="button" className={cls} onClick={() => onCycle(slug)} title={tip}>
      <span className="me-1">{icon}</span>
      {name}
    </button>
  );
}

/* ===================== Typeahead + tokens (pure React) ===================== */
function TypeaheadMulti({
  id,
  label,
  placeholder,
  options,
  selected,
  onChange,
  freeInput = true,
  minChars = 1,
  maxItems = 1000,
  showValueRight = false,
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const optsMap = useMemo(() => {
    const m = new Map();
    (options || []).forEach((o) => m.set(o.value, o.label));
    return m;
  }, [options]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (query.length < minChars) return [];
    const out = (options || []).filter((o) => {
      if ((selected || []).includes(o.value)) return false;
      return (
        (o.label || "").toLowerCase().includes(query) ||
        (o.value || "").toLowerCase().includes(query)
      );
    });
    return out.slice(0, maxItems);
  }, [q, options, selected, minChars, maxItems]);

  const add = (val) => {
    const v = (val || "").trim();
    if (!v) return;
    if (!(selected || []).includes(v)) onChange([...(selected || []), v]);
    setQ("");
    setHi(0);
    setOpen(true);
    inputRef.current?.focus();
  };

  const remove = (val) => onChange((selected || []).filter((v) => v !== val));

  const onKeyDown = (e) => {
    if (!open && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = filtered[hi];
      if (pick) add(pick.value);
      else if (freeInput && q.trim().length >= minChars) add(q.trim());
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && q === "" && (selected || []).length) {
      onChange(selected.slice(0, -1));
    }
  };

  useEffect(() => {
    const handler = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, []);

  const showMenu = open && q.trim().length >= minChars;

  return (
    <div className="mb-3" ref={wrapRef}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="position-relative">
        <input
          id={id}
          ref={inputRef}
          className="form-control"
          placeholder={placeholder}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setHi(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        {showMenu && (
          <div
            className="dropdown-menu show w-100 mt-1"
            style={{ maxHeight: 320, overflowY: "auto", zIndex: 1000 }}
          >
            {filtered.length === 0 && (
              <div className="dropdown-item text-muted">No matches…</div>
            )}
            {filtered.map((o, idx) => (
              <button
                type="button"
                key={o.value}
                className={`dropdown-item d-flex justify-content-between ${
                  idx === hi ? "active" : ""
                }`}
                onMouseEnter={() => setHi(idx)}
                onClick={() => add(o.value)}
                title={o.value !== o.label ? o.value : undefined}
              >
                <span>{o.label}</span>
                {showValueRight && o.value !== o.label && (
                  <small className="text-muted">{o.value}</small>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2">
        {(selected || []).map((val) => (
          <span
            key={val}
            className="badge rounded-pill text-bg-light me-2 mb-2"
            title={val}
          >
            {optsMap.get(val) || val}{" "}
            <button
              type="button"
              className="btn btn-sm btn-link p-0 ms-1 align-baseline"
              onClick={() => remove(val)}
              aria-label={`Remove ${optsMap.get(val) || val}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ===================== Page ===================== */
export default function Finder() {
  const { props } = usePage();
  const {
    seriesList,
    filters = {},
    genres = [],
    tags: tagsFromServer = [],
    groups: groupsFromServer = [],
    types: typesFromServer = [],
    languages: langsFromServer = [],

    // Optional suggestion arrays
    publishersOriginal = [],
    publishersEnglish = [],
    producersOriginal = [],
    producersEnglish = [],
    readingListOptions = ["Reading", "Completed", "Dropped", "Plan to Read"],
  } = props;

  const results = seriesList?.data ?? [];
  const links = seriesList?.links ?? [];

  /* collapsed */
  const [collapsed, setCollapsed] = useState(loadCollapsed());
  const toggleCollapsed = () => setCollapsed((v) => (saveCollapsed(!v), !v));

  /* sort (NU keys to UI) */
  const sortMap = {
    last_updated: "sdate",
    title: "title",
    rating: "rate",
    chapters: "ch",
    readers: "readers",
    reviews: "reviews",
    created: "cdate",
  };
  const sortRev = Object.fromEntries(Object.entries(sortMap).map(([k, v]) => [v, k]));
  const [sortBy, setSortBy] = useState(
    sortRev[filters.sort || "sdate"] || "last_updated"
  );
  const [sortDir, setSortDir] = useState(
    (filters.dir || "desc") === "asc" ? "asc" : "desc"
  );

  /* basic */
  const [title, setTitle] = useState(filters.title || "");

  /* types / languages (checkboxes) */
  const typeOptions = useMemo(
    () => (Array.isArray(typesFromServer) ? typesFromServer : []),
    [typesFromServer]
  );
  const [types, setTypes] = useState(() =>
    parseCSV(filters.types || (filters.type || ""))
  );
  const toggleType = (t) =>
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const langOptions = useMemo(
    () => (Array.isArray(langsFromServer) ? langsFromServer : []),
    [langsFromServer]
  );
  const [languages, setLanguages] = useState(() => parseCSV(filters.languages));
  const toggleLang = (l) =>
    setLanguages((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));

  /* genres tri-state */
  const [genreLogic, setGenreLogic] = useState(
    (filters.genres_logic || "and").toLowerCase() === "or" ? "or" : "and"
  );
  const initialInc = new Set(parseCSV(filters.genres_inc));
  const initialExc = new Set(parseCSV(filters.genres_exc));
  const [genreState, setGenreState] = useState(() => {
    const m = {};
    (genres || []).forEach((g) => {
      if (initialInc.has(g.slug)) m[g.slug] = "inc";
      else if (initialExc.has(g.slug)) m[g.slug] = "exc";
      else m[g.slug] = null;
    });
    return m;
  });
  const cycleGenre = (slug) =>
    setGenreState((prev) => ({
      ...prev,
      [slug]: prev[slug] === null ? "inc" : prev[slug] === "inc" ? "exc" : null,
    }));

  /* TAGS */
  const tagOptions = useMemo(
    () => (tagsFromServer || []).map((t) => ({ value: t.slug, label: t.name })),
    [tagsFromServer]
  );
  const [tagMode, setTagMode] = useState((filters.tags_logic || "or").toLowerCase());
  const [tagsInc, setTagsInc] = useState(() => parseCSV(filters.tags_inc || ""));
  const [tagsExc, setTagsExc] = useState(() => parseCSV(filters.tags_exc || ""));

  /* GROUPS */
  const groupOptions = useMemo(
    () =>
      (groupsFromServer || []).map((g) => ({
        value: g.slug || g.name,
        label: g.name || g.slug,
      })),
    [groupsFromServer]
  );
  const [groupMode, setGroupMode] = useState("inc");
  const [groupsInc, setGroupsInc] = useState(() =>
    parseCSV(filters.groups_inc || filters.groups_include || "")
  );
  const [groupsExc, setGroupsExc] = useState(() =>
    parseCSV(filters.groups_exc || filters.groups_exclude || "")
  );

  /* Reading Lists */
  const readingOpts = useMemo(() => listToOptions(readingListOptions), [readingListOptions]);
  const [readingMode, setReadingMode] = useState("exc");
  const [readingInc, setReadingInc] = useState(() =>
    parseCSV(filters.reading_lists_inc || "")
  );
  const [readingExc, setReadingExc] = useState(() =>
    parseCSV(filters.reading_lists_exc || "")
  );

  /* Publishers */
  const pubOOptions = useMemo(
    () => (publishersOriginal || []).map((n) => ({ value: n, label: n })),
    [publishersOriginal]
  );
  const pubEOptions = useMemo(
    () => (publishersEnglish || []).map((n) => ({ value: n, label: n })),
    [publishersEnglish]
  );
  const [pubOMode, setPubOMode] = useState("inc");
  const [pubOInc, setPubOInc] = useState(() =>
    parseCSV(filters.publisher_original_include || "")
  );
  const [pubOExc, setPubOExc] = useState(() =>
    parseCSV(filters.publisher_original_exclude || "")
  );
  const [pubEMode, setPubEMode] = useState("inc");
  const [pubEInc, setPubEInc] = useState(() =>
    parseCSV(filters.publisher_english_include || "")
  );
  const [pubEExc, setPubEExc] = useState(() =>
    parseCSV(filters.publisher_english_exclude || "")
  );

  /* Producers */
  const prodOOptions = useMemo(
    () => (producersOriginal || []).map((n) => ({ value: n, label: n })),
    [producersOriginal]
  );
  const prodEOptions = useMemo(
    () => (producersEnglish || []).map((n) => ({ value: n, label: n })),
    [producersEnglish]
  );
  const [prodOMode, setProdOMode] = useState("inc");
  const [prodOInc, setProdOInc] = useState(() =>
    parseCSV(filters.original_producer_include || "")
  );
  const [prodOExc, setProdOExc] = useState(() =>
    parseCSV(filters.original_producer_exclude || "")
  );
  const [prodEMode, setProdEMode] = useState("inc");
  const [prodEInc, setProdEInc] = useState(() =>
    parseCSV(filters.english_producer_include || "")
  );
  const [prodEExc, setProdEExc] = useState(() =>
    parseCSV(filters.english_producer_exclude || "")
  );

  /* counts / dates */
  const [chaptersMin, setChaptersMin] = useState(filters.chapters_min || "");
  const [reviewsMin, setReviewsMin] = useState(filters.reviews_min || "");
  const [ratingsMin, setRatingsMin] = useState(filters.ratings_min || "");
  const [readersMin, setReadersMin] = useState(filters.readers_min || "");
  const [ratingMin, setRatingMin] = useState(filters.rating_min || "");
  const [freqMax, setFreqMax] = useState(filters.release_freq_max || "");
  const [firstMin, setFirstMin] = useState(filters.first_release_min || "");
  const [lastMin, setLastMin] = useState(filters.last_release_min || "");

  const listForMode = (mode, incArr, excArr) => (mode === "inc" ? incArr : excArr);
  const setterForMode = (mode, setInc, setExc) => (mode === "inc" ? setInc : setExc);

  /* ---------- routing base + first-visit gate (NU-like) ---------- */
  const FINDER_ROUTE =
    typeof route === "function" ? route("series.finder") : "/series-finder";

  // treat only these as harmless defaults that shouldn't force "applied" mode
  const defaultish = new Set(["sort", "dir", "tags_logic", "genres_logic"]);
  const hasMeaningfulFilters = Object.entries(filters || {}).some(
    ([k, v]) => !defaultish.has(k) && v != null && String(v).trim() !== ""
  );
  const isAppliedFromServer = (filters?.sf === "1") || hasMeaningfulFilters;
  const autoApplyEnabledRef = useRef(isAppliedFromServer);

  /* build & submit query */
  const submitQuery = (extra = {}, replace = true) => {
    const incGenres = Object.entries(genreState)
      .filter(([, v]) => v === "inc")
      .map(([slug]) => slug);
    const excGenres = Object.entries(genreState)
      .filter(([, v]) => v === "exc")
      .map(([slug]) => slug);

    const query = {
      title: title || undefined,
      types: toCSV(types),
      languages: toCSV(languages),

      genres_logic: genreLogic,
      genres_inc: toCSV(incGenres),
      genres_exc: toCSV(excGenres),
      tags_logic: tagMode,
      tags_inc: toCSV(tagsInc),
      tags_exc: toCSV(tagsExc),

      groups_inc: toCSV(groupsInc),
      groups_exc: toCSV(groupsExc),

      reading_lists_inc: toCSV(readingInc),
      reading_lists_exc: toCSV(readingExc),

      publisher_original_include: toCSV(pubOInc),
      publisher_original_exclude: toCSV(pubOExc),
      publisher_english_include: toCSV(pubEInc),
      publisher_english_exclude: toCSV(pubEExc),

      original_producer_include: toCSV(prodOInc),
      original_producer_exclude: toCSV(prodOExc),
      english_producer_include: toCSV(prodEInc),
      english_producer_exclude: toCSV(prodEExc),

      chapters_min: chaptersMin || undefined,
      reviews_min: reviewsMin || undefined,
      ratings_min: ratingsMin || undefined,
      readers_min: readersMin || undefined,
      rating_min: ratingMin || undefined,
      release_freq_max: freqMax || undefined,
      first_release_min: firstMin || undefined,
      last_release_min: lastMin || undefined,

      sort: sortMap[sortBy] || "sdate",
      dir: sortDir,

      page: undefined,
      ...extra,
    };

    router.get(FINDER_ROUTE, query, { preserveScroll: true, preserveState: true, replace });
  };

  /* auto-apply (debounced) — but NOT on first clean visit */
  useEffect(() => {
    if (!autoApplyEnabledRef.current) return;
    const t = setTimeout(() => submitQuery({}, true), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    title,
    types,
    languages,
    genreState,
    genreLogic,
    tagMode,
    tagsInc,
    tagsExc,

    groupsInc,
    groupsExc,
    readingInc,
    readingExc,

    pubOInc,
    pubOExc,
    pubEInc,
    pubEExc,
    prodOInc,
    prodOExc,
    prodEInc,
    prodEExc,

    chaptersMin,
    reviewsMin,
    ratingsMin,
    readersMin,
    ratingMin,
    freqMax,
    firstMin,
    lastMin,
    sortBy,
    sortDir,
  ]);

  const applyNow = () => {
    autoApplyEnabledRef.current = true;           // enable auto-apply after first click
    submitQuery({ sf: 1, page: 1 }, true);        // NU-like: add sf=1, reset to page 1
  };

  const clearAll = () => {
    autoApplyEnabledRef.current = false;          // disable until user applies again
    router.get(FINDER_ROUTE, {}, {                // clean URL: no defaults
      preserveScroll: true,
      replace: true,
      preserveState: false,                       // reset client state from server
    });
  };

  /* pagination helpers */
  const pageFromUrl = (u) => {
    try {
      return parseInt(new URL(u, window.location.origin).searchParams.get("page") || "1", 10);
    } catch {
      return 1;
    }
  };

  return (
    <Layout title="Series Finder">
      <Head title="Series Finder" />

      <div className="container my-3">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h1 className="h3 mb-0">Series Finder</h1>
          <button
            type="button"
            className="btn btn-link text-danger fw-semibold"
            onClick={toggleCollapsed}
          >
            ⚙ {collapsed ? "[ Show Filters ]" : "[ Hide Filters ]"}
          </button>
        </div>

        {/* FILTERS */}
        {!collapsed && (
          <div className="card mb-3 shadow-sm">
            <div className="card-body">
              {/* search + sort */}
              <div className="row g-3 align-items-end">
                <div className="col-md-6">
                  <label className="form-label">
                    Series Contains
                    <InfoButton title="Series Contains">
                      Search words that appear in a series title. Use plain keywords; it
                      does a simple “contains” match.
                    </InfoButton>
                  </label>
                  <input
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title contains…"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">
                    Sort By
                    <InfoButton title="Sort By">Primary sort field for results.</InfoButton>
                  </label>
                  <select
                    className="form-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="last_updated">Last Updated</option>
                    <option value="title">Title</option>
                    <option value="rating">Rating</option>
                    <option value="chapters">Chapters</option>
                    <option value="readers">Readers</option>
                    <option value="reviews">Reviews</option>
                    <option value="created">Created</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">
                    Order
                    <InfoButton title="Order">Ascending or descending.</InfoButton>
                  </label>
                  <select
                    className="form-select"
                    value={sortDir}
                    onChange={(e) => setSortDir(e.target.value)}
                  >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </div>
              </div>

              <hr className="my-4" />

              {/* Type checkboxes */}
              <div className="mb-3">
                <h6 className="mb-2">
                  Series Type
                  <InfoButton title="Series Type">
                    Type of work (e.g., Web Novel, Light Novel). Checked types are
                    included.
                  </InfoButton>
                </h6>
                <div className="row">
                  {typeOptions.map((t) => (
                    <div className="col-6 col-md-4 col-lg-3" key={t}>
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`type-${t}`}
                          checked={types.includes(t)}
                          onChange={() => toggleType(t)}
                        />
                        <label className="form-check-label" htmlFor={`type-${t}`}>
                          {titleCase(t)}
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Language checkboxes */}
              <div className="mb-3">
                <h6 className="mb-2">
                  Language
                  <InfoButton title="Language">
                    Original language of the series. Checked languages are included.
                  </InfoButton>
                </h6>
                <div className="row">
                  {langOptions.map((l) => (
                    <div className="col-6 col-md-4 col-lg-3" key={l}>
                      <div className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`lang-${l}`}
                          checked={languages.includes(l)}
                          onChange={() => toggleLang(l)}
                        />
                        <label className="form-check-label" htmlFor={`lang-${l}`}>
                          {l}
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Genres tri-state */}
              <div className="mb-2">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center">
                    <h6 className="mb-0 me-2">
                      Genre
                      <InfoButton title="Genre">
                        Click once to <strong>include</strong>, twice to{" "}
                        <strong>exclude</strong>, third time to clear. AND = must match
                        all included; OR = any.
                      </InfoButton>
                    </h6>
                    <select
                      className="form-select form-select-sm w-auto ms-2"
                      value={genreLogic}
                      onChange={(e) => setGenreLogic(e.target.value)}
                      title="AND = match ALL; OR = match ANY"
                    >
                      <option value="and">AND</option>
                      <option value="or">OR</option>
                    </select>
                  </div>
                  <div className="text-muted small">
                    Click once = Include ✔ &nbsp; | &nbsp; Click twice = Exclude ⛔
                  </div>
                </div>
                <div>
                  {(genres || []).map((g) => (
                    <GenrePill
                      key={g.slug}
                      name={g.name}
                      slug={g.slug}
                      state={genreState[g.slug] ?? null}
                      onCycle={cycleGenre}
                    />
                  ))}
                </div>
              </div>

              <hr className="my-4" />

              {/* TAGS */}
              <div className="row g-3">
                <div className="col-md-2">
                  <label className="form-label">
                    Tags Mode
                    <InfoButton title="Tags Mode">
                      <strong>OR</strong>: match any included tag. <strong>AND</strong>:
                      must contain all included tags.
                    </InfoButton>
                  </label>
                  <select
                    className="form-select"
                    value={tagMode}
                    onChange={(e) => setTagMode(e.target.value)}
                  >
                    <option value="or">OR (any)</option>
                    <option value="and">AND (match all)</option>
                  </select>
                </div>
                <div className="col-md-5">
                  <div className="d-flex align-items-center">
                    <label className="form-label mb-0">Tags Include</label>
                    <InfoButton title="Tags Include">
                      Results must contain these tags (according to Tags Mode).
                    </InfoButton>
                  </div>
                  <TypeaheadMulti
                    id="tags-inc"
                    placeholder="Type to search tags…"
                    options={tagOptions}
                    selected={tagsInc}
                    onChange={setTagsInc}
                    freeInput={false}
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>
                <div className="col-md-5">
                  <div className="d-flex align-items-center">
                    <label className="form-label mb-0">Tags Exclude</label>
                    <InfoButton title="Tags Exclude">
                      Hide series that contain any of these tags.
                    </InfoButton>
                  </div>
                  <TypeaheadMulti
                    id="tags-exc"
                    placeholder="Type to search tags…"
                    options={tagOptions}
                    selected={tagsExc}
                    onChange={setTagsExc}
                    freeInput={false}
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* GROUP */}
              <div className="mb-2">
                <div className="d-flex align-items-center mb-1">
                  <h6 className="mb-0 me-2">
                    Group
                    <InfoButton title="Group">
                      Filter by scanlator/translation groups. <strong>Include</strong> =
                      must have any selected. <strong>Exclude</strong> = must have none.
                    </InfoButton>
                  </h6>
                  <span className="me-1">[</span>
                  <select
                    className="form-select form-select-sm w-auto"
                    value={groupMode}
                    onChange={(e) => setGroupMode(e.target.value)}
                  >
                    <option value="inc">Include</option>
                    <option value="exc">Exclude</option>
                  </select>
                  <span className="ms-1">]</span>
                </div>
                <TypeaheadMulti
                  id="groups-one"
                  placeholder="Type to search groups…"
                  options={groupOptions}
                  selected={listForMode(groupMode, groupsInc, groupsExc)}
                  onChange={setterForMode(groupMode, setGroupsInc, setGroupsExc)}
                  freeInput
                  minChars={1}
                  maxItems={1000}
                  showValueRight={false}
                />
              </div>

              {/* READING LIST */}
              <div className="mb-2">
                <div className="d-flex align-items-center mb-1">
                  <h6 className="mb-0 me-2">
                    Reading Lists
                    <InfoButton title="Reading Lists">
                      Filter against your reading list status (Reading, Completed, etc.).
                    </InfoButton>
                  </h6>
                  <span className="me-1">[</span>
                  <select
                    className="form-select form-select-sm w-auto"
                    value={readingMode}
                    onChange={(e) => setReadingMode(e.target.value)}
                  >
                    <option value="exc">Exclude</option>
                    <option value="inc">Include</option>
                  </select>
                  <span className="ms-1">]</span>
                </div>
                <TypeaheadMulti
                  id="reading-one"
                  placeholder="Select…"
                  options={readingOpts}
                  selected={listForMode(readingMode, readingInc, readingExc)}
                  onChange={setterForMode(readingMode, setReadingInc, setReadingExc)}
                  freeInput={false}
                  minChars={0}
                  maxItems={1000}
                  showValueRight={false}
                />
              </div>

              <hr className="my-4" />

              {/* PUBLISHERS */}
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">
                      Original Publisher
                      <InfoButton title="Original Publisher">
                        Publisher in the original language/region.
                      </InfoButton>
                    </h6>
                    <span className="me-1">[</span>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={pubOMode}
                      onChange={(e) => setPubOMode(e.target.value)}
                    >
                      <option value="inc">Include</option>
                      <option value="exc">Exclude</option>
                    </select>
                    <span className="ms-1">]</span>
                  </div>
                  <TypeaheadMulti
                    id="pub-o-one"
                    placeholder="Type to search original publishers…"
                    options={pubOOptions}
                    selected={listForMode(pubOMode, pubOInc, pubOExc)}
                    onChange={setterForMode(pubOMode, setPubOInc, setPubOExc)}
                    freeInput
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>

                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">
                      English Publisher
                      <InfoButton title="English Publisher">
                        English-language publisher or license holder.
                      </InfoButton>
                    </h6>
                    <span className="me-1">[</span>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={pubEMode}
                      onChange={(e) => setPubEMode(e.target.value)}
                    >
                      <option value="inc">Include</option>
                      <option value="exc">Exclude</option>
                    </select>
                    <span className="ms-1">]</span>
                  </div>
                  <TypeaheadMulti
                    id="pub-e-one"
                    placeholder="Type to search English publishers…"
                    options={pubEOptions}
                    selected={listForMode(pubEMode, pubEInc, pubEExc)}
                    onChange={setterForMode(pubEMode, setPubEInc, setPubEExc)}
                    freeInput
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* PRODUCERS */}
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">
                      Original Producer
                      <InfoButton title="Original Producer">
                        Production studio or group for the original release.
                      </InfoButton>
                    </h6>
                    <span className="me-1">[</span>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={prodOMode}
                      onChange={(e) => setProdOMode(e.target.value)}
                    >
                      <option value="inc">Include</option>
                      <option value="exc">Exclude</option>
                    </select>
                    <span className="ms-1">]</span>
                  </div>
                  <TypeaheadMulti
                    id="prod-o-one"
                    placeholder="Type to search original producers…"
                    options={prodOOptions}
                    selected={listForMode(prodOMode, prodOInc, prodOExc)}
                    onChange={setterForMode(prodOMode, setProdOInc, setProdOExc)}
                    freeInput
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>

                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">
                      English Producer
                      <InfoButton title="English Producer">
                        Production studio or group involved with the English release.
                      </InfoButton>
                    </h6>
                    <span className="me-1">[</span>
                    <select
                      className="form-select form-select-sm w-auto"
                      value={prodEMode}
                      onChange={(e) => setProdEMode(e.target.value)}
                    >
                      <option value="inc">Include</option>
                      <option value="exc">Exclude</option>
                    </select>
                    <span className="ms-1">]</span>
                  </div>
                  <TypeaheadMulti
                    id="prod-e-one"
                    placeholder="Type to search English producers…"
                    options={prodEOptions}
                    selected={listForMode(prodEMode, prodEInc, prodEExc)}
                    onChange={setterForMode(prodEMode, setProdEInc, setProdEExc)}
                    freeInput
                    minChars={1}
                    maxItems={1000}
                    showValueRight={false}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* Counts & Dates */}
              <div className="row g-3">
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Chapters <span className="text-muted">[min]</span>
                    <InfoButton title="Chapters (min)">
                      Minimum number of chapters a series must have.
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={chaptersMin}
                    onChange={(e) => setChaptersMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Release Frequency <span className="text-muted">[max days]</span>
                    <InfoButton title="Release Frequency">
                      Average days between chapter releases (lower is faster).
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    className="form-control"
                    value={freqMax}
                    onChange={(e) => setFreqMax(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Reviews <span className="text-muted">[min]</span>
                    <InfoButton title="Reviews (min)">
                      Minimum total reviews (any rating).
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={reviewsMin}
                    onChange={(e) => setReviewsMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Rating <span className="text-muted">[min]</span>
                    <InfoButton title="Average Rating (min)">
                      Minimum average review rating (0–5).
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    className="form-control"
                    value={ratingMin}
                    onChange={(e) => setRatingMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    # Ratings <span className="text-muted">[min]</span>
                    <InfoButton title="# Ratings (min)">
                      Minimum number of ratings (reviews with a rating).
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={ratingsMin}
                    onChange={(e) => setRatingsMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Readers <span className="text-muted">[min]</span>
                    <InfoButton title="Readers (min)">
                      Minimum number of users who added the series to any list.
                    </InfoButton>
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={readersMin}
                    onChange={(e) => setReadersMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    First Release Date <span className="text-muted">[min]</span>
                    <InfoButton title="First Release Date (min)">
                      Earliest chapter date must be on/after this date.
                    </InfoButton>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={firstMin}
                    onChange={(e) => setFirstMin(e.target.value)}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Last Release Date <span className="text-muted">[min]</span>
                    <InfoButton title="Last Release Date (min)">
                      Most recent chapter date must be on/after this date.
                    </InfoButton>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={lastMin}
                    onChange={(e) => setLastMin(e.target.value)}
                  />
                </div>
              </div>

              <div className="mt-3 d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={clearAll}
                >
                  Clear Filters
                </button>
                <button type="button" className="btn btn-primary" onClick={applyNow}>
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESULTS */}
        <div className="list-group shadow-sm">
          {results.length === 0 && isAppliedFromServer && (
            <div className="list-group-item">No series found for these filters.</div>
          )}

          {results.map((s) => (
            <div key={s.id} className="list-group-item">
              <div className="d-flex">
                {s.image_url ? (
                  <img
                    src={s.image_url}
                    alt={s.title}
                    className="rounded me-3"
                    style={{ width: 80, height: 110, objectFit: "cover" }}
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="bg-light me-3 rounded"
                    style={{ width: 80, height: 110 }}
                  />
                )}

                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start">
                    <Link
                      href={`/series/${s.slug}`}
                      className="h5 mb-1 text-decoration-none"
                    >
                      {s.title}
                    </Link>
                    <div className="text-nowrap small text-muted">
                      {s.updated_at ? new Date(s.updated_at).toLocaleDateString() : ""}
                    </div>
                  </div>

                  <div className="small text-muted mb-1">
                    <strong className="me-2 text-uppercase">{s.type}</strong>
                    {s.chapters_count ? <>📄 {s.chapters_count} &nbsp;</> : null}
                    👥 {s.readers_count ?? 0} &nbsp; 📝 {s.reviews_count ?? 0}
                    {s.reviews_avg_rating ? (
                      <> &nbsp; ⭐ {parseFloat(s.reviews_avg_rating).toFixed(1)}/5</>
                    ) : null}
                  </div>

                  <div className="mb-2">
                    {(s.genres || []).slice(0, 8).map((g) => (
                      <span key={g.slug} className="badge bg-secondary me-1 mb-1">
                        {g.name}
                      </span>
                    ))}
                  </div>

                  {s.description && (
                    <div
                      className="text-secondary"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {s.description}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* pagination (re-route via submitQuery to keep filters & page) */}
        {Array.isArray(links) && links.length > 0 && (
          <nav
            className="mt-3 d-flex justify-content-center flex-wrap gap-2"
            aria-label="Pagination"
          >
            {links.map((l, i) => {
              if (!l.url) {
                return (
                  <span
                    key={i}
                    className="btn btn-sm btn-outline-secondary disabled"
                    dangerouslySetInnerHTML={{ __html: l.label }}
                  />
                );
              }
              const targetPage = pageFromUrl(l.url);
              return (
                <a
                  key={i}
                  href="#"
                  className={`btn btn-sm ${l.active ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={(e) => {
                    e.preventDefault();
                    autoApplyEnabledRef.current = true; // keep “applied” mode while paging
                    submitQuery({ sf: 1, page: targetPage }, false);
                  }}
                  dangerouslySetInnerHTML={{ __html: l.label }}
                />
              );
            })}
          </nav>
        )}
      </div>
    </Layout>
  );
}
