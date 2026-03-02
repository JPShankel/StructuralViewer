import React from 'react';
import styles from '../Shared/sidebar.module.css';

export interface LayerRowProps {
  indent: number;
  label: string;
  icon?: React.ReactNode;
  iconClassName?: string;
  right?: React.ReactNode;
  onClickLabel?: () => void;
  muted?: boolean;
  isSelected?: boolean;
  isHoveredFromViewport?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  tabIndex?: number;
  dataLayerKey?: string;
  dataLayerType?: string;
}

export function LayerRow({
  indent,
  label,
  icon,
  iconClassName,
  right,
  onClickLabel,
  muted,
  isSelected,
  isHoveredFromViewport,
  onMouseEnter,
  onMouseLeave,
  tabIndex,
  dataLayerKey,
  dataLayerType,
}: LayerRowProps) {
  const rootClassName = [
    styles.layersRowRoot,
    isSelected ? styles.layersRowRootSelected : '',
    isHoveredFromViewport ? styles.layersRowRootViewportHovered : '',
    onMouseEnter ? styles.layersRowRootHoverable : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      className={rootClassName}
      style={{ paddingLeft: 8 + indent * 14 }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      tabIndex={tabIndex}
      data-layer-key={dataLayerKey}
      data-layer-type={dataLayerType}
    >
      <div
        className={`${styles.layersRowLabel} ${muted ? styles.layersRowLabelMuted : ''} ${onClickLabel ? styles.layersRowLabelClickable : ''}`.trim()}
        onClick={onClickLabel}
        title={label}
      >
        {icon ? (
          <span className={styles.layersRowLabelWithIcon}>
            <span
              className={[styles.layersRowIcon, iconClassName].filter(Boolean).join(' ')}
              aria-hidden="true"
            >
              {icon}
            </span>
            <span className={styles.layersRowLabelText}>{label}</span>
          </span>
        ) : (
          label
        )}
      </div>
      {right ? <div className={styles.layersRowRight}>{right}</div> : null}
    </div>
  );
}
