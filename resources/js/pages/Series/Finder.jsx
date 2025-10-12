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

const slugify = (s) =>
  (s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

/* ===================== Tri-state Genre pill ===================== */
/** state: "inc" | "exc" | null (✔ include / ⛔ exclude / neutral) */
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
  const title =
    state === "inc"
      ? "Included (click to exclude)"
      : state === "exc"
      ? "Excluded (click to clear)"
      : "Not selected (click to include)";
  return (
    <button type="button" className={cls} onClick={() => onCycle(slug)} title={title}>
      <span className="me-1">{icon}</span>
      {name}
    </button>
  );
}

/* ===================== SearchSelect (label-only UI; multi, CSV-like) ===================== */
/**
 * Props:
 *  - id, label, placeholder
 *  - options: [{ value: 'slug', label: 'Pretty Name' }]
 *  - selected: array of slugs
 *  - onChange: (newArrayOfSlugs) => void
 *
 * UI shows only labels. Internally stores/returns slugs.
 * Users may type labels separated by comma. Unknown labels get slugified fallback.
 */
function SearchSelect({ id, label, placeholder, options, selected, onChange }) {
  const nameToSlug = useMemo(() => {
    const m = new Map();
    (options || []).forEach((o) => m.set(o.label.toLowerCase(), o.value));
    return m;
  }, [options]);

  const slugToName = useMemo(() => {
    const m = new Map();
    (options || []).forEach((o) => m.set(o.value, o.label));
    return m;
  }, [options]);

  // pretty text in the input
  const [text, setText] = useState("");
  useEffect(() => {
    const labels = (selected || []).map((s) => slugToName.get(s) || s);
    setText(labels.join(", "));
  }, [selected, slugToName]);

  const commit = () => {
    const parts = text
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const slugs = parts.map((p) => nameToSlug.get(p.toLowerCase()) || slugify(p));
    const unique = Array.from(new Set(slugs));
    onChange(unique);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
      e.currentTarget.blur();
    }
  };

  const listId = `${id}-list`;
  return (
    <div className="mb-2">
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        list={listId}
        id={id}
        className="form-control"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
        autoComplete="off"
      />
      <datalist id={listId}>
        {(options || []).map((o) => (
          // label-only display — no slug duplication in the UI
          <option key={o.value} value={o.label} />
        ))}
      </datalist>

      {/* tokens */}
      <div className="mt-2">
        {(selected || []).map((val) => (
          <span
            key={val}
            className="badge rounded-pill text-bg-light me-2 mb-2"
            title={val}
          >
            {slugToName.get(val) || val}{" "}
            <button
              type="button"
              className="btn btn-sm btn-link p-0 ms-1 align-baseline"
              onClick={() => onChange(selected.filter((v) => v !== val))}
              aria-label={`Remove ${slugToName.get(val) || val}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ===================== Typeahead + tokens (pure React) ===================== */
/**
 * props:
 *  - id, label, placeholder
 *  - options: [{ value, label }]
 *  - selected: [value]; onChange(newSelected)
 *  - freeInput: allow adding non-suggested text by Enter (default true)
 *  - showValue: whether to show the slug in the dropdown (default: false)
 */
function TypeaheadMulti({
  id,
  label,
  placeholder,
  options,
  selected,
  onChange,
  freeInput = true,
  showValue = false,
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const optsMap = useMemo(() => {
    const m = new Map();
    options.forEach((o) => m.set(o.value, o.label));
    return m;
  }, [options]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const out = options.filter((o) => {
      if (selected.includes(o.value)) return false;
      if (!query) return true;
      return (
        o.label.toLowerCase().includes(query) ||
        o.value.toLowerCase().includes(query)
      );
    });
    return out.slice(0, 100);
  }, [q, options, selected]);

  const add = (val) => {
    const v = (val || "").trim();
    if (!v) return;
    if (!selected.includes(v)) onChange([...selected, v]);
    setQ("");
    setHi(0);
    setOpen(true);
    inputRef.current?.focus();
  };

  const remove = (val) => onChange(selected.filter((v) => v !== val));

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
      else if (freeInput && q.trim()) add(q.trim());
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && q === "" && selected.length) {
      onChange(selected.slice(0, -1));
    }
  };

  // close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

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
        {open && (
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
              >
                <span>{o.label}</span>
                {showValue ? (
                  <small className="text-muted">{o.value}</small>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* tokens */}
      <div className="mt-2">
        {selected.map((val) => (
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

    // Optional suggestion arrays (can be empty)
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
    genres.forEach((g) => {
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

  /* TAGS (typeahead include/exclude + mode) — hide slug in dropdown */
  const tagOptions = useMemo(
    () => (tagsFromServer || []).map((t) => ({ value: t.slug, label: t.name })),
    [tagsFromServer]
  );
  const [tagMode, setTagMode] = useState((filters.tags_logic || "or").toLowerCase());
  const [tagsInc, setTagsInc] = useState(() => parseCSV(filters.tags_inc || ""));
  const [tagsExc, setTagsExc] = useState(() => parseCSV(filters.tags_exc || ""));

  /* GROUPS (SearchSelect single field + mode) */
  const groupOptions = useMemo(
    () =>
      (groupsFromServer || []).map((g) => ({
        value: g.slug || g.name,
        label: g.name || g.slug,
      })),
    [groupsFromServer]
  );
  const [groupMode, setGroupMode] = useState("inc"); // Include | Exclude selector
  const [groupsInc, setGroupsInc] = useState(() =>
    parseCSV(filters.groups_inc || filters.groups_include || "")
  );
  const [groupsExc, setGroupsExc] = useState(() =>
    parseCSV(filters.groups_exc || filters.groups_exclude || "")
  );

  /* Reading Lists (SearchSelect single field + mode) */
  const readingOpts = useMemo(() => listToOptions(readingListOptions), [readingListOptions]);
  const [readingMode, setReadingMode] = useState("exc"); // default Exclude
  const [readingInc, setReadingInc] = useState(() =>
    parseCSV(filters.reading_lists_inc || "")
  );
  const [readingExc, setReadingExc] = useState(() =>
    parseCSV(filters.reading_lists_exc || "")
  );

  /* Publishers (SearchSelect single field + mode) */
  const pubOOptions = useMemo(
    () => (publishersOriginal || []).map((n) => ({ value: slugify(n), label: n })),
    [publishersOriginal]
  );
  const pubEOptions = useMemo(
    () => (publishersEnglish || []).map((n) => ({ value: slugify(n), label: n })),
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

  /* Producers (SearchSelect single field + mode) */
  const prodOOptions = useMemo(
    () => (producersOriginal || []).map((n) => ({ value: slugify(n), label: n })),
    [producersOriginal]
  );
  const prodEOptions = useMemo(
    () => (producersEnglish || []).map((n) => ({ value: slugify(n), label: n })),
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

  /* helpers for single-field include/exclude controls */
  const listForMode = (mode, incArr, excArr) => (mode === "inc" ? incArr : excArr);
  const setterForMode = (mode, setInc, setExc) => (mode === "inc" ? setInc : setExc);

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

      // genres & tags
      genres_logic: genreLogic,
      genres_inc: toCSV(incGenres),
      genres_exc: toCSV(excGenres),
      tags_logic: tagMode,
      tags_inc: toCSV(tagsInc),
      tags_exc: toCSV(tagsExc),

      // groups
      groups_inc: toCSV(groupsInc),
      groups_exc: toCSV(groupsExc),

      // reading lists
      reading_lists_inc: toCSV(readingInc),
      reading_lists_exc: toCSV(readingExc),

      // publishers
      publisher_original_include: toCSV(pubOInc),
      publisher_original_exclude: toCSV(pubOExc),
      publisher_english_include: toCSV(pubEInc),
      publisher_english_exclude: toCSV(pubEExc),

      // producers
      original_producer_include: toCSV(prodOInc),
      original_producer_exclude: toCSV(prodOExc),
      english_producer_include: toCSV(prodEInc),
      english_producer_exclude: toCSV(prodEExc),

      // counts / dates
      chapters_min: chaptersMin || undefined,
      reviews_min: reviewsMin || undefined,
      ratings_min: ratingsMin || undefined,
      readers_min: readersMin || undefined,
      rating_min: ratingMin || undefined,
      release_freq_max: freqMax || undefined,
      first_release_min: firstMin || undefined,
      last_release_min: lastMin || undefined,

      // sort
      sort: sortMap[sortBy] || "sdate",
      dir: sortDir,

      page: undefined, // reset pagination
      ...extra,
    };

    const path = typeof route === "function" ? route("series.finder") : "/series";
    router.get(path, query, { preserveScroll: true, preserveState: true, replace });
  };

  /* auto-apply (debounced) */
  useEffect(() => {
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

  const applyNow = () => submitQuery({}, true);
  const clearAll = () => {
    const path = typeof route === "function" ? route("series.finder") : "/series";
    router.get(path, {}, { preserveScroll: true, replace: true });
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
                  <label className="form-label">Series Contains</label>
                  <input
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title contains…"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Sort By</label>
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
                  <label className="form-label">Order</label>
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
                <h6 className="mb-2">Type</h6>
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
                <h6 className="mb-2">Language</h6>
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
                    <h6 className="mb-0 me-2">Genre</h6>
                    <select
                      className="form-select form-select-sm w-auto"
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
                  {genres.map((g) => (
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

              {/* TAGS (typeahead include/exclude) — showValue=false */}
              <div className="row g-3">
                <div className="col-md-2">
                  <label className="form-label">Tags Mode</label>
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
                  <TypeaheadMulti
                    id="tags-inc"
                    label="Tags Include"
                    placeholder="Type to search tags…"
                    options={tagOptions}
                    selected={tagsInc}
                    onChange={setTagsInc}
                    freeInput={false}
                    showValue={false}
                  />
                </div>
                <div className="col-md-5">
                  <TypeaheadMulti
                    id="tags-exc"
                    label="Tags Exclude"
                    placeholder="Type to search tags…"
                    options={tagOptions}
                    selected={tagsExc}
                    onChange={setTagsExc}
                    freeInput={false}
                    showValue={false}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* GROUP (SearchSelect single field + mode) */}
              <div className="mb-2">
                <div className="d-flex align-items-center mb-1">
                  <h6 className="mb-0 me-2">Group</h6>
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
                <SearchSelect
                  id="group-one"
                  placeholder="Type to search group database"
                  options={groupOptions}
                  selected={listForMode(groupMode, groupsInc, groupsExc)}
                  onChange={setterForMode(groupMode, setGroupsInc, setGroupsExc)}
                />
              </div>

              {/* READING LIST (SearchSelect single field + mode) */}
              <div className="mb-2">
                <div className="d-flex align-items-center mb-1">
                  <h6 className="mb-0 me-2">Reading Lists</h6>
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
                <SearchSelect
                  id="reading-one"
                  placeholder="Select…"
                  options={readingOpts}
                  selected={listForMode(readingMode, readingInc, readingExc)}
                  onChange={setterForMode(readingMode, setReadingInc, setReadingExc)}
                />
              </div>

              <hr className="my-4" />

              {/* PUBLISHERS (SearchSelect each single field + mode) */}
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">Original Publisher</h6>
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
                  <SearchSelect
                    id="pub-o-one"
                    placeholder="Type to search original publishers"
                    options={pubOOptions}
                    selected={listForMode(pubOMode, pubOInc, pubOExc)}
                    onChange={setterForMode(pubOMode, setPubOInc, setPubOExc)}
                  />
                </div>

                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">English Publisher</h6>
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
                  <SearchSelect
                    id="pub-e-one"
                    placeholder="Type to search english publishers"
                    options={pubEOptions}
                    selected={listForMode(pubEMode, pubEInc, pubEExc)}
                    onChange={setterForMode(pubEMode, setPubEInc, setPubEExc)}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* PRODUCERS (SearchSelect each single field + mode) */}
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">Original Producer</h6>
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
                  <SearchSelect
                    id="prod-o-one"
                    placeholder="Type to search original producers"
                    options={prodOOptions}
                    selected={listForMode(prodOMode, prodOInc, prodOExc)}
                    onChange={setterForMode(prodOMode, setProdOInc, setProdOExc)}
                  />
                </div>

                <div className="col-md-6">
                  <div className="d-flex align-items-center mb-1">
                    <h6 className="mb-0 me-2">English Producer</h6>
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
                  <SearchSelect
                    id="prod-e-one"
                    placeholder="Type to search english producers"
                    options={prodEOptions}
                    selected={listForMode(prodEMode, prodEInc, prodEExc)}
                    onChange={setterForMode(prodEMode, setProdEInc, setProdEExc)}
                  />
                </div>
              </div>

              <hr className="my-4" />

              {/* Counts & Dates */}
              <div className="row g-3">
                <div className="col-6 col-md-3">
                  <label className="form-label">
                    Chapters <span className="text-muted">[min]</span>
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
          {results.length === 0 && (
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

        {/* pagination */}
        {Array.isArray(links) && links.length > 0 && (
          <nav
            className="mt-3 d-flex justify-content-center flex-wrap gap-2"
            aria-label="Pagination"
          >
            {links.map((l, i) =>
              l.url ? (
                <Link
                  key={i}
                  href={l.url}
                  className={`btn btn-sm ${
                    l.active ? "btn-primary" : "btn-outline-secondary"
                  }`}
                  dangerouslySetInnerHTML={{ __html: l.label }}
                  preserveScroll
                />
              ) : (
                <span
                  key={i}
                  className="btn btn-sm btn-outline-secondary disabled"
                  dangerouslySetInnerHTML={{ __html: l.label }}
                />
              )
            )}
          </nav>
        )}
      </div>
    </Layout>
  );
}
