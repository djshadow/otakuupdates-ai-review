import React from 'react';

export default function SectionHeader({
  children,
  as: Tag = 'h2',
  accent = '#7B73F3',       // soft purple accent (change per section if you want)
  className = '',
  sizeClass = 'display-4',  // Bootstrap size; try 'h2'/'h1' if you prefer
}) {
  return (
    <div className={`ou-section-header ${className}`}>
      <Tag className={`mb-0 fw-bold ${sizeClass}`}>{children}</Tag>

      {/* stretchy curved underline */}
      <svg
        className="ou-underline"
        viewBox="0 0 600 40"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* thick colored stroke */}
        <path
          d="M6 28 C 140 50, 460 0, 594 16"
          fill="none"
          stroke={accent}
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* tiny highlight line for a little pop */}
        <path
          d="M6 30 C 140 52, 460 2, 594 18"
          fill="none"
          stroke="rgba(255,255,255,.85)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
