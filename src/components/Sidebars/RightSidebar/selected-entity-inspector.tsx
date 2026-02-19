import React, { useState } from 'react';

import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/stores/selection-store';
import styles from './right-sidebar.module.css';

function safeJsonPretty(raw: string): { pretty: string; parsed: unknown; success: boolean } {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return { parsed, pretty: JSON.stringify(parsed, null, 2), success: true };
  } catch {
    return { parsed: null, pretty: raw, success: false };
  }
}

function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className={copied ? `${styles.seiCopyButton} ${styles.seiCopyButtonCopied}` : styles.seiCopyButton}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        } catch {
          // ignore (clipboard might not be available in all embed scenarios)
        }
      }}
      title={copied ? 'Copied' : `Copy ${label}`}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className={styles.seiRow}>
      <div className={styles.seiRowLabel}>{label}</div>
      <div className={styles.seiRowValue}>{value}</div>
    </div>
  );
}

export function SelectedEntityInspector() {
  const ecsStatus = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const selected = useSelectionStore((s) => s.selected);

  const entityRow = selected ? entitiesByApplicationId[selected.applicationId] : null;

  const json = React.useMemo(() => {
    if (!entityRow) return null;
    return safeJsonPretty(entityRow.jsonData);
  }, [entityRow]);

  if (!selected) {
    return <div className={styles.seiEmpty}>No selection. Click an entity in the viewport to see its data here.</div>;
  }

  if (ecsStatus !== 'ready') {
    return <div className={styles.seiEmpty}>ECS is not ready yet ({ecsStatus}). Once loaded, selection details will appear here.</div>;
  }

  if (!entityRow) {
    return (
      <div className={styles.seiEmpty}>
        Selected entity not found in ECS.
        <div className={styles.seiEmptyRow}>
          <div className={styles.seiPill}>applicationId: {selected.applicationId}</div>
          <div className={styles.seiPill}>meshKey: {selected.meshKey}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.seiRoot}>
      <div className={styles.seiSection}>
        <div className={styles.seiSectionHeader}>
          <div className={styles.seiSectionTitle}>Entity</div>
          <div className={styles.seiSectionActions}>
            <CopyButton value={entityRow.applicationId} label="applicationId" />
            <CopyButton value={entityRow.jsonData} label="JSON" />
          </div>
        </div>
        <div className={styles.seiSectionBody}>
          <Row label="applicationId" value={entityRow.applicationId} />
          <Row label="type" value={entityRow.type ?? '—'} />
          <Row label="id" value={entityRow.id} />
          <Row label="projectId" value={entityRow.projectId} />
          <Row label="isActive" value={String(entityRow.isActive)} />
          <Row label="createdAt" value={entityRow.createdAt} />
        </div>
      </div>

      <details className={styles.seiSection} open>
        <summary className={styles.seiDetailsSummary}>
          <div className={styles.seiSectionTitle}>JSON</div>
          <div className={styles.seiMonoLabel}>{json?.success ? 'parsed' : 'raw'}</div>
        </summary>
        <div className={styles.seiMonoBlock}>{json?.pretty ?? ''}</div>
      </details>
    </div>
  );
}
