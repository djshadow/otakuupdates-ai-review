import React, { useEffect, useRef, useState } from "react";
import { Link, router } from "@inertiajs/react";

/* ---------- Route helpers (safe with or without Ziggy) ---------- */
const hasRoute = (name) => { try { return typeof route === "function" && route().has(name); } catch { return false; } };

const hrefSeriesFinder = (params = {}) => {
  const base = { sort: "sdate", dir: "desc", sf: 1, ...params };
  if (hasRoute("series.finder")) return route("series.finder", base);
  const qs = new URLSearchParams(base).toString();
  return `/series-finder?${qs}`;
};
const hrefSeries = (slug) => hasRoute("series.show") ? route("series.show", { series: slug }) : `/series/${slug}`;
const hrefGroup  = (slug) => hasRoute("group.show")  ? route("group.show",  { group:  slug }) : `/group/${slug}`;
const hrefGroupsIndex = (params = {}) => {
  if (hasRoute("groups.index")) return route("groups.index", params);
  const qs = new URLSearchParams(params).toString();
  return `/groups${qs ? `?${qs}` : ""}`;
};

/* ---------- Small helpers ---------- */
const absolutize = (u) => {
  if (!u) return null;
  // Already absolute or data/blob
  if (/^(https?:|data:|blob:)/i.test(u)) return u;
  // Ensure leading slash for common public paths
  if (u.startsWith("/")) return u;
  return `/${u}`;
};

/* ---------- Component ---------- */
export default function SearchBox({
  // expects ?q=..., ?kind=series|group, ?type=anime|manga|novel|drama
  suggestUrl = hasRoute("api.search.suggest") ? route("api.search.suggest") : "/api/search/suggest",
  minChars = 2,
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [loading, setLoading] = useState(false);

  const [entity, setEntity] = useState("series"); // 'series' | 'group'
  const [ctype, setCtype]   = useState("anime");  // used only when entity==='series'

  const [items, setItems] = useState([]);
  const wrapRef  = useRef(null);
  const inputRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
    };
  }, []);

  // Debounced live suggestions
  useEffect(() => {
    const term = q.trim();
    setHi(0);
    if (term.length < minChars) { setItems([]); return; }

    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const url = new URL(suggestUrl, window.location.origin);
        url.searchParams.set("q", term);
        url.searchParams.set("kind", entity);
        if (entity === "series" && ctype) url.searchParams.set("type", ctype);

        const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
        let raw = [];
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json)) raw = json;
          else if (Array.isArray(json?.items)) raw = json.items;
          else if (Array.isArray(json?.data))  raw = json.data;
        }

        const normalized = (raw || []).map((it) => ({
          id: it.id,
          slug: it.slug,
          title: it.title || it.name || "",
          image_url: it.image_url || it.avatar || it.image || null, // will normalize below
          type: it.type || null,
          scope: entity,
        }));

        setItems(normalized);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
        setOpen(true);
      }
    }, 180);

    return () => clearTimeout(t);
  }, [q, entity, ctype, suggestUrl, minChars]);

  const kDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((i) => Math.min(i + 1, Math.max(items.length - 1, 0))); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter")  { e.preventDefault(); onEnter(); }
    else if (e.key === "Escape") { setOpen(false); }
  };

  const goToItem = (it) => {
    if (!it) return;
    if (it.scope === "group") router.visit(hrefGroup(it.slug));
    else router.visit(hrefSeries(it.slug));
    setOpen(false);
  };

  // Enter = always open a results page; clicking a suggestion goes direct
  const onEnter = () => {
    const term = q.trim();
    if (!term) return;

    if (entity === "group") {
      router.visit(hrefGroupsIndex({ q: term }));
    } else {
      const params = { title: term, sort: "sdate", dir: "desc" };
      if (ctype) params.types = ctype;
      router.visit(hrefSeriesFinder(params));
    }
    setOpen(false);
  };

  const hiParts = (text, needle) => {
    const n = (needle || "").trim();
    if (!n) return text;
    const safe = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(${safe})`, "ig");
    return String(text || "").split(re).map((p, i) =>
      i % 2 === 1 ? <strong key={`b${i}`}>{p}</strong> : <span key={`t${i}`}>{p}</span>
    );
  };

  const showMenu = open && q.trim().length >= minChars;

  return (
    <div ref={wrapRef} className="ou-searchbox">
      {/* Header */}
      <div className="ou-sb-header">Search</div>

      {/* Body card: input + filters + suggestions */}
      <div className="ou-sb-body">
        {/* Input row */}
        <div className="ou-sb-row">
          <input
            className="form-control ou-sb-input"
            placeholder="Search …"
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={kDown}
            autoComplete="off"
            ref={inputRef}
          />
          <button type="button" className="btn ou-sb-btn" onClick={onEnter} aria-label="Search">
            <i className="bi bi-search" />
          </button>
        </div>

        {/* Mode + type */}
        <div className="ou-sb-filters">
          <div className="me-3">
            <label className="form-check me-3">
              <input
                type="radio" name="sb-entity" className="form-check-input me-1"
                checked={entity === "series"} onChange={() => setEntity("series")}
              />
              <span>Series</span>
            </label>
            <label className="form-check">
              <input
                type="radio" name="sb-entity" className="form-check-input me-1"
                checked={entity === "group"} onChange={() => setEntity("group")}
              />
              <span>Group</span>
            </label>
          </div>

          <div className="ou-types ms-auto">
            {["anime", "manga", "novel", "drama"].map((t) => (
              <label key={t} className={`form-check form-check-inline ${entity === "group" ? "text-muted" : ""}`}>
                <input
                  type="radio" name="sb-ctype" className="form-check-input me-1"
                  disabled={entity === "group"}
                  checked={ctype === t} onChange={() => setCtype(t)}
                />
                <span className="text-capitalize">{t}</span>
              </label>
            ))}
          </div>

          <Link href={hrefSeriesFinder()} className="ms-2 small text-primary text-decoration-underline">
            Series Finder
          </Link>
        </div>

        {/* Suggestions */}
        {showMenu && (
          <div className="ou-sb-menu">
            {loading && <div className="ou-sb-item text-muted">Searching…</div>}

            {!loading && items.length === 0 && (
              <>
                <div className="ou-sb-item text-muted">No quick matches</div>
                <button
                  type="button"
                  className="ou-sb-item"
                  onClick={onEnter}
                  title="Open Finder with this query"
                >
                  <div className="ou-sb-fallback me-2"><i className="bi bi-search" /></div>
                  <div>
                    Search <strong>{q.trim()}</strong>{" "}
                    {entity === "group" ? "in Groups (Finder)" : `in ${ctype} (Finder)`}
                  </div>
                </button>
              </>
            )}

            {items.map((it, idx) => (
              <button
                key={`${it.scope}:${it.slug || it.id}:${idx}`}
                type="button"
                className={`ou-sb-item ${idx === hi ? "active" : ""}`}
                onMouseEnter={() => setHi(idx)}
                onClick={() => goToItem(it)}
              >
                {it.image_url ? (
                  <img
                    src={absolutize(it.image_url)}   /* <- normalize to /path or absolute */
                    alt=""
                    className="ou-sb-thumb"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/images/placeholder-56x42.png"; }}
                  />
                ) : (
                  <div className="ou-sb-thumb placeholder" />
                )}
                <div className="ou-sb-text">
                  <div className="ou-sb-line">{hiParts(it.title, q)}</div>
                  <div className="ou-sb-sub">{it.scope === "group" ? "Group" : (it.type ? it.type : "Series")}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scoped styles */}
      <style>{`
        .ou-searchbox { width: 440px; max-width: 92vw; }
        .ou-sb-header {
          font-weight: 700; background:#0b0b12; color:#fff;
          padding:.65rem .9rem; border-radius:.8rem .8rem 0 0;
        }
        .ou-sb-body {
          background:#fff; border:1px solid #e6e6f0; border-top:0;
          border-radius:0 0 .8rem .8rem;
          box-shadow:0 1rem 2rem rgba(0,0,0,.08);
          overflow:hidden;
        }
        .ou-sb-row { display:flex; gap:.6rem; padding:.75rem .9rem .6rem .9rem; }
        .ou-sb-input { flex:1; border:2px solid #6c62ff33; outline:0; }
        .ou-sb-input:focus { border-color:#6c62ff80; box-shadow:0 0 0 2px #6c62ff20; }
        .ou-sb-btn { background:#4f6fff; color:#fff; padding:0 .95rem; }
        .ou-sb-filters { display:flex; align-items:center; gap:.5rem; padding:.25rem .9rem .75rem .9rem; border-top:1px dashed #eef0f6; flex-wrap:wrap; }
        .ou-types { white-space:nowrap; }
        .ou-sb-menu { border-top:1px solid #eef0f6; max-height:340px; overflow:auto; }
        .ou-sb-item { width:100%; display:flex; align-items:center; gap:.6rem; padding:.6rem .9rem; background:transparent; border:0; text-align:left; }
        .ou-sb-item.active, .ou-sb-item:hover { background:#eef3ff; }
        .ou-sb-thumb { width:42px; height:56px; object-fit:cover; border-radius:.25rem; background:#f2f2f6; flex:0 0 auto; }
        .ou-sb-thumb.placeholder { background:#eef2f7; }
        .ou-sb-text .ou-sb-line { font-weight:600; }
        .ou-sb-text .ou-sb-sub { font-size:.8rem; color:#6b7280; }
        .ou-sb-fallback { width:42px; height:56px; display:flex; align-items:center; justify-content:center; border-radius:.25rem; border:1px dashed #cbd5e1; color:#64748b; }
      `}</style>
    </div>
  );
}
