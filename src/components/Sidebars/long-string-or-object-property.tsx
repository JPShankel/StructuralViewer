import React from 'react';
import { CopyButton } from './copy-button';
import { ViewerInspectorPanelComponentProperty } from './RightSidebar/viewer-inspector-panel-component-property';
import styles from './RightSidebar/right-sidebar.module.css';

export interface LongStringOrObjectPropertyProps {
  label: string;
  value: string | number;
  displayString: string;
  isLongString: boolean;
  isObject: boolean;
  onEntitySelect?: (applicationId: string) => void;
}

export function LongStringOrObjectProperty({
  label,
  value,
  displayString,
  isLongString,
  isObject,
  onEntitySelect,
}: LongStringOrObjectPropertyProps) {
  if (isLongString || isObject) {
    return (
      <div className={styles.longStringWrap}>
        <div className={styles.longStringHeader}>
          <div className={styles.longStringLabel}>{label}</div>
          <CopyButton value={displayString} label={label} variant="iconSmall" />
        </div>
        <div className={styles.longStringBlock}>{displayString || '(empty)'}</div>
      </div>
    );
  }

  return <ViewerInspectorPanelComponentProperty label={label} value={value} onEntitySelect={onEntitySelect} />;
}
