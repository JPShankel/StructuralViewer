import React, { useMemo, useState } from 'react';

import { useEcsStore } from '@/contexts/ECSContext';
import { useSelectionStore } from '@/contexts/SelectionContext';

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
      style={{
        height: 26,
        padding: '0 10px',
        borderRadius: 8,
        border: '1px solid rgba(255,255,255,0.10)',
        background: copied ? 'rgba(123,223,242,0.10)' : 'rgba(255,255,255,0.06)',
        color: 'rgba(231,234,243,0.85)',
        cursor: 'pointer',
        fontSize: 12,
      }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '120px 1fr',
        gap: 10,
        padding: '6px 8px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        alignItems: 'center',
      }}
    >
      <div style={{ fontSize: 12, color: 'rgba(231,234,243,0.72)' }}>{label}</div>
      <div style={{ fontSize: 12, color: '#e7eaf3', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value}
      </div>
    </div>
  );
}

export function SelectedEntityInspector() {
  const ecsStatus = useEcsStore((s) => s.status);
  const entitiesByApplicationId = useEcsStore((s) => s.entitiesByApplicationId);
  const selected = useSelectionStore((s) => s.selected);

  const entityRow = selected ? entitiesByApplicationId[selected.applicationId] : null;

  const json = useMemo(() => {
    if (!entityRow) return null;
    return safeJsonPretty(entityRow.jsonData);
  }, [entityRow]);

  const styles = useMemo(() => {
    const border = '1px solid rgba(255,255,255,0.08)';
    return {
      empty: { padding: 12, borderRadius: 10, border, background: 'rgba(255,255,255,0.04)', color: 'rgba(231,234,243,0.75)', fontSize: 12, lineHeight: 1.5 } as React.CSSProperties,
      section: { border, borderRadius: 10, overflow: 'hidden', background: 'rgba(255,255,255,0.03)' } as React.CSSProperties,
      sectionHeader: { padding: '10px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.06)' } as React.CSSProperties,
      sectionTitle: { fontSize: 12, fontWeight: 650, color: '#e7eaf3' } as React.CSSProperties,
      sectionBody: { padding: 0 } as React.CSSProperties,
      monoBlock: {
        padding: 10,
        fontSize: 11,
        lineHeight: 1.45,
        color: 'rgba(231,234,243,0.88)',
        background: 'rgba(0,0,0,0.25)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        overflow: 'auto',
        maxHeight: 260,
        whiteSpace: 'pre',
      } as React.CSSProperties,
      pill: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '3px 8px',
        borderRadius: 999,
        border,
        background: 'rgba(255,255,255,0.05)',
        color: 'rgba(231,234,243,0.78)',
        fontSize: 12,
      } as React.CSSProperties,
    };
  }, []);

  if (!selected) {
    return <div style={styles.empty}>No selection. Click an entity in the viewport to see its data here.</div>;
  }

  if (ecsStatus !== 'ready') {
    return <div style={styles.empty}>ECS is not ready yet ({ecsStatus}). Once loaded, selection details will appear here.</div>;
  }

  if (!entityRow) {
    return (
      <div style={styles.empty}>
        Selected entity not found in ECS.
        <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={styles.pill}>applicationId: {selected.applicationId}</div>
          <div style={styles.pill}>meshKey: {selected.meshKey}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionTitle}>Entity</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <CopyButton value={entityRow.applicationId} label="applicationId" />
            <CopyButton value={entityRow.jsonData} label="JSON" />
          </div>
        </div>
        <div style={styles.sectionBody}>
          <Row label="applicationId" value={entityRow.applicationId} />
          <Row label="type" value={entityRow.type ?? '—'} />
          <Row label="id" value={entityRow.id} />
          <Row label="projectId" value={entityRow.projectId} />
          <Row label="isActive" value={String(entityRow.isActive)} />
          <Row label="createdAt" value={entityRow.createdAt} />
        </div>
      </div>

      <details style={styles.section} open>
        <summary
          style={{
            ...styles.sectionHeader,
            cursor: 'pointer',
            listStyle: 'none',
          }}
        >
          <div style={styles.sectionTitle}>JSON</div>
          <div style={{ fontSize: 12, color: 'rgba(231,234,243,0.72)' }}>
            {json?.success ? 'parsed' : 'raw'}
          </div>
        </summary>
        <div style={styles.monoBlock}>{json?.pretty ?? ''}</div>
      </details>
    </div>
  );
}


