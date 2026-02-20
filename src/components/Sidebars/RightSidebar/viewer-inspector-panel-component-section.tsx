/**
 * Viewer Inspector Panel Component Section - Collapsible section for component properties
 * Flat "property tree" style + lazy render on expand
 */

import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import styles from './viewer-inspector-panel-component-section.module.css';

interface ViewerInspectorPanelComponentSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

export function ViewerInspectorPanelComponentSection({
  title,
  icon,
  children,
  defaultOpen = false,
  actions,
  meta,
}: ViewerInspectorPanelComponentSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={styles.sectionRoot}>
      <div className={styles.sectionHeader}>
        <button type="button" className={styles.sectionTrigger} onClick={() => setIsOpen((v) => !v)}>
          {isOpen ? <ChevronDown className={styles.chevron} /> : <ChevronRight className={styles.chevron} />}
          <span className={styles.sectionIconWrap}>{icon}</span>
          <span className={styles.sectionTitleText}>{title}</span>
        </button>
        {meta != null && <div className={styles.sectionMeta}>{meta}</div>}
        {actions != null && (
          <div className={styles.sectionActions} onClick={(e) => e.stopPropagation()}>
            {actions}
          </div>
        )}
      </div>
      {isOpen && <div className={styles.sectionBody}>{children}</div>}
    </div>
  );
}
