// resources/js/Pages/Home.jsx
import React, { useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import Layout from "@/Layouts/Layout";
import OffcanvasSidebar from "@/Components/OffcanvasSidebar";
import SectionHeader from "@/Components/SectionHeader";
import ChapterTable from "@/Components/ChapterTable";

/* ---------- helpers ---------- */
const formatLongDate = (dateString) => {
  if (!dateString) return "Unknown Date";
  const d = new Date(dateString);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const dayKey = (dateString) => {
  if (!dateString) return "unknown";
  const d = new Date(dateString);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/* ---------- page ---------- */
export default function Home({ groups = [], seriesByType = {}, chapters = [] }) {
  const [activeTab, setActiveTab] = useState("anime");

  // Group chapters by day (newest day first)
  const chaptersByDay = useMemo(() => {
    const map = {};
    chapters.forEach((ch) => {
      const k = dayKey(ch.date);
      if (!map[k]) map[k] = [];
      map[k].push(ch);
    });
    const keys = Object.keys(map).sort((a, b) =>
      a === "unknown" ? 1 : b === "unknown" ? -1 : new Date(b) - new Date(a)
    );
    return { keys, map };
  }, [chapters]);

  const mediaTabs = ["anime", "manga", "novel", "drama"];

  return (
    <Layout>
      {/* ========== Latest Groups & Series ========== */}
      <section className="pt-3 pt-lg-5">
        <div className="container">
          <div className="row g-4 g-lg-5">
            {/* Latest Groups */}
            <div className="col-lg-6 position-relative mb-4 mb-md-0">
              <SectionHeader accent="#7B73F3" className="mb-3" sizeClass="display-3">
                Latest Groups.
              </SectionHeader>

              <ul className="list-group list-group-flush">
                {(groups || []).map((group) => (
                  <li key={group.id} className="list-group-item">
                    <h6 className="fw-normal mb-0">
                      <Link href={`/group/${group.slug}`}>{group.name || group.title}</Link>
                    </h6>
                  </li>
                ))}
              </ul>
            </div>

            {/* Latest Series (tabs) */}
            <div className="col-lg-6 position-relative">
              <SectionHeader accent="#7B73F3" className="mb-3" sizeClass="display-3">
                Latest Series.
              </SectionHeader>

              <ul className="nav nav-pills ou-pills-soft mb-3">
                {mediaTabs.map((type) => (
                  <li key={type} className="nav-item me-2 mb-2">
                    <button
                      className={`nav-link ${activeTab === type ? "active" : ""}`}
                      onClick={() => setActiveTab(type)}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  </li>
                ))}
              </ul>

              <div className="tab-content">
                {mediaTabs.map((type) =>
                  activeTab === type ? (
                    <div key={type} className="tab-pane show active">
                      <ul className="list-group list-group-flush">
                        {(seriesByType?.[type] || []).map((item) => (
                          <li key={item.id} className="list-group-item">
                            <h6 className="fw-normal mb-0">
                              <Link href={`/series/${item.slug}`}>{item.title}</Link>
                            </h6>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== Latest Chapters (by day) ========== */}
      <section className="pt-0" id="latest-chapters">
        <div className="container">
          <div className="row">
            {/* Main */}
            <div className="col-lg-9 col-xl-9">
              <h2 className="mb-3">Latest Chapters</h2>

              {chaptersByDay.keys.length === 0 ? (
                <div className="alert alert-light">No chapters found.</div>
              ) : (
                chaptersByDay.keys.map((k) => {
                  const dayList = chaptersByDay.map[k];
                  const anyDate = dayList.find((ch) => !!ch?.date)?.date || null;

                  return (
                    <div key={k} className="mb-4">
                      <h5 className="fw-semibold mb-2">
                        {k === "unknown" ? "Unknown Date" : formatLongDate(anyDate)}
                      </h5>

                      {/* unified table used across the app */}
                      <ChapterTable chapters={dayList} mode="home" showDate={false} />
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />
          </div>
        </div>
      </section>
    </Layout>
  );
}
