// components/SearchSelect.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';

export default function SearchSelect({
  id,
  placeholder = 'Type to search…',
  options = [], // [{ value: 'ability-steal', label: 'Ability Steal' }, ...]
  value,        // CSV string of slugs, e.g. "ability-steal, reincarnation"
  onChange,     // receives CSV string of slugs
  dropdownLabel = 'Include',  // you switch this outside to "Exclude" when needed
}) {
  // map name->slug and slug->name
  const nameToSlug = useMemo(() => {
    const m = new Map();
    options.forEach(o => m.set(o.label.toLowerCase(), o.value));
    return m;
  }, [options]);

  const slugToName = useMemo(() => {
    const m = new Map();
    options.forEach(o => m.set(o.value, o.label));
    return m;
  }, [options]);

  // internal text shown to user (pretty labels only)
  const [text, setText] = useState('');

  // reflect external slugs CSV -> readable labels in the input
  useEffect(() => {
    const slugs = (value || '').split(',').map(s => s.trim()).filter(Boolean);
    const labels = slugs.map(s => slugToName.get(s) || s);
    setText(labels.join(', '));
  }, [value, slugToName]);

  // when user types, we keep pretty text; on blur/enter we convert to slugs
  const commitPrettyToSlugs = () => {
    const parts = text.split(',').map(s => s.trim()).filter(Boolean);
    const outSlugs = parts.map(p => nameToSlug.get(p.toLowerCase()) || p.toLowerCase().replace(/\s+/g, '-'));
    const unique = Array.from(new Set(outSlugs));
    onChange(unique.join(', '));
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPrettyToSlugs();
      e.currentTarget.blur();
    }
  };

  const listId = `${id}-list`;

  return (
    <div className="position-relative">
      <input
        list={listId}
        className="form-control"
        placeholder={placeholder}
        value={text}
        onChange={e => setText(e.target.value)}
        onBlur={commitPrettyToSlugs}
        onKeyDown={onKeyDown}
        aria-label={dropdownLabel}
      />
      <datalist id={listId}>
        {options.map(o => (
          // IMPORTANT: value is the PRETTY label; we DO NOT include slug in UI
          <option key={o.value} value={o.label} />
        ))}
      </datalist>
    </div>
  );
}
