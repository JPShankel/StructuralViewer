import React from 'react';

export function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        opacity={off ? 0.55 : 0.95}
      />
      {!off ? (
        <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.7" />
      ) : (
        <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.7" />
      )}
    </svg>
  );
}
