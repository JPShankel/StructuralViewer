/**
 * Viewer Inspector Design Properties (external viewer)
 * Placeholder for the Design tab; full design properties require the main Hedral application.
 */

import React from 'react';
import { Activity } from 'lucide-react';
import styles from './right-sidebar.module.css';

export function ViewerInspectorDesignProperties() {
  return (
    <div className={styles.designRoot}>
      <Activity className={styles.designIcon} />
      <div className={styles.designTitle}>Design</div>
      <div className={styles.designDesc}>
        Design properties (section, material, design results) are available in the full Hedral application.
      </div>
    </div>
  );
}
