import React, { useState } from 'react';

/**
 * Renders [spoiler]...[/spoiler] blocks as toggleable content.
 * Non-spoiler text stays visible.
 */
export default function SpoilerText({ text = '' }) {
  if (!text) return null;

  // Split by spoiler tags, keep delimiters using regex groups
  const parts = text.split(/(\[spoiler\]|\[\/spoiler\])/i);

  const nodes = [];
  let i = 0;
  while (i < parts.length) {
    const part = parts[i];

    if (/\[spoiler\]/i.test(part)) {
      // collect until [/spoiler]
      let inner = '';
      i++;
      while (i < parts.length && !/\[\/spoiler\]/i.test(parts[i])) {
        inner += parts[i];
        i++;
      }
      // skip the closing tag
      if (i < parts.length && /\[\/spoiler\]/i.test(parts[i])) i++;

      nodes.push(<SpoilerBlock key={`sp-${i}`} content={inner} />);
    } else if (/\[\/spoiler\]/i.test(part)) {
      // stray closing tag, ignore
      i++;
    } else {
      // plain content
      nodes.push(<span key={`t-${i}`}>{part}</span>);
      i++;
    }
  }

  return <>{nodes}</>;
}

function SpoilerBlock({ content }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="d-inline-block">
      <button
        type="button"
        className={`btn btn-sm ${open ? 'btn-dark' : 'btn-outline-dark'} ms-1 me-1`}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Hide Spoiler' : 'Show Spoiler'}
      </button>
      {open && (
        <span className="d-inline-block bg-dark text-light p-2 rounded ms-2">
          {content}
        </span>
      )}
    </span>
  );
}
