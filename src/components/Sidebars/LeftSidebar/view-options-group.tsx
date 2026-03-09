import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import styles from '../Shared/sidebar.module.css';
import { GroupChevron } from './layers-tree-primitives';

export interface ViewOptionsGroupProps {
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export function ViewOptionsGroup({
  children,
  defaultOpen = true,
}: ViewOptionsGroupProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        className={styles.layersViewOptionsTrigger}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <GroupChevron open={open} />
        <Settings size={14} style={{ flexShrink: 0 }} />
        <span>View Options</span>
      </button>
      {open ? (
        <div className={styles.layersViewOptionsContent}>{children}</div>
      ) : null}
    </div>
  );
}
