import React from 'react';
import { Link } from '@inertiajs/react';

function formatDate(dateString) {
  const d = new Date(dateString);
  return d.toLocaleDateString();
}

export default function ChapterTable({ chapters, mode = 'group' }) {
  return (
    <table className="table table-striped" style={{ width: '100%' }}>
      <thead className="table-light">
        <tr>
          <th className="px-4 py-2 text-left">Date</th>
          {mode === 'group' ? (
            <th className="px-4 py-2 text-left">Series</th>
          ) : (
            <th className="px-4 py-2 text-left">Group</th>
          )}
          <th className="px-4 py-2 text-left">Chapter</th>
        </tr>
      </thead>
      <tbody>
        {chapters && chapters.length > 0 ? (
          chapters.map((chapter, index) => (
            <tr key={index}>
              <td className="px-4 py-2">{chapter.date ? formatDate(chapter.date) : ''}</td>
              <td className="px-4 py-2">
                {mode === 'group' ? (
                  chapter.series ? (
                    <Link href={`/series/${chapter.series.slug}`} className="text-primary">
                      {chapter.series.title}
                    </Link>
                  ) : (
                    'N/A'
                  )
                ) : (
                  chapter.group ? (
                    <Link href={`/group/${chapter.group.slug}`} className="text-primary">
                      {chapter.group.name}
                    </Link>
                  ) : (
                    'N/A'
                  )
                )}
              </td>
              <td className="px-4 py-2">
                {chapter.url ? (
                  <a 
                    href={`/extok/${chapter.id}`}        /* Use chapter.id or chapter.url_hash as code */
                    target="_blank" 
                    rel="nofollow" 
                    className="text-primary text-decoration-underline"
                  >
                    {chapter.title || chapter.chapter_number}
                  </a>
                ) : (
                  chapter.title || chapter.chapter_number
                )}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan="3" className="px-4 py-2">No chapters found.</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
