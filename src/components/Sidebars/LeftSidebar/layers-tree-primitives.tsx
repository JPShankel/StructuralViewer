import React from 'react';
import styles from '../Shared/sidebar.module.css';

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

export interface LayersIconButtonProps {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export function LayersIconButton({
  title,
  onClick,
  disabled,
  children,
}: LayersIconButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={styles.layersIconButton}
    >
      {children}
    </button>
  );
}

export function GroupChevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={open ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
