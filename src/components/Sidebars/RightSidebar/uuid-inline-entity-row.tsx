/**
 * UUID property row that can expand inline to show the referenced entity's components.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { shouldAutoExpandUuid } from '@/utils/ecs-component-property-utils';
import { Text } from '../value-text';
import { useInspectorContext } from './inspector-context';
import { renderDefaultComponent } from './viewer-inspector-panel-component';
import styles from './viewer-inspector-panel-component-property.module.css';

interface UuidInlineEntityRowProps {
  label: string;
  applicationId: string;
  unit?: string;
  onEntitySelect?: (applicationId: string) => void;
  renderPropertyRow: (label: string, children: React.ReactNode) => React.ReactNode;
}

export function UuidInlineEntityRow({
  label,
  applicationId,
  unit,
  onEntitySelect,
  renderPropertyRow,
}: UuidInlineEntityRowProps) {
  const { getEntityByApplicationId } = useInspectorContext();
  const autoExpand = shouldAutoExpandUuid(label);
  const [open, setOpen] = useState(autoExpand);
  const entity = useMemo(() => getEntityByApplicationId(applicationId), [applicationId, getEntityByApplicationId]);
  const componentNames = entity?.componentNames ?? [];
  const isExpandable = componentNames.length > 0;

  const handleEntitySelect = useCallback(() => {
    onEntitySelect?.(applicationId);
  }, [onEntitySelect, applicationId]);

  const idNode = onEntitySelect ? (
    <button type="button" className={styles.entityLink} onClick={handleEntitySelect} title={`Select entity ${applicationId}`}>
      {applicationId}
    </button>
  ) : (
    applicationId
  );

  const content = useMemo(() => {
    if ((!autoExpand && !open) || !entity) return null;
    return (
      <div className={styles.inlineExpandBody}>
        {componentNames.map((componentName) => {
          const rendered = renderDefaultComponent(entity, componentName, onEntitySelect, getEntityByApplicationId);
          return rendered ? <div key={componentName}>{rendered}</div> : null;
        })}
      </div>
    );
  }, [autoExpand, open, entity, componentNames, onEntitySelect, getEntityByApplicationId]);

  if (!entity) {
    return renderPropertyRow(
      label,
      <Text title={`Entity ${applicationId}`}>
        <span className={styles.mutedSpan}>{applicationId}</span>
        {unit && <span className={styles.unitSpan}>{unit}</span>}
      </Text>
    );
  }

  if (!isExpandable) {
    return renderPropertyRow(
      label,
      <Text title={applicationId}>
        {idNode}
        {unit && <span className={styles.unitSpan}>{unit}</span>}
      </Text>
    );
  }

  if (autoExpand) {
    return (
      <div className={styles.uuidRowBorder}>
        {renderPropertyRow(
          label,
          <Text title={applicationId}>
            {idNode}
            {unit && <span className={styles.unitSpan}>{unit}</span>}
          </Text>
        )}
        {content}
      </div>
    );
  }

  return (
    <div className={styles.uuidRowBorder}>
      <div className={styles.uuidExpandRow}>
        <div className={styles.uuidExpandLabel}>{label}</div>
        <button
          type="button"
          className={styles.uuidExpandTrigger}
          onClick={() => setOpen((v) => !v)}
          title={open ? 'Collapse' : 'Expand'}
        >
          {open ? <ChevronDown className={styles.chevron} /> : <ChevronRight className={styles.chevron} />}
          <Text title={applicationId}>{applicationId}</Text>
          {unit && <span className={styles.unitSpanShrink}>{unit}</span>}
        </button>
      </div>
      {open && content}
    </div>
  );
}
