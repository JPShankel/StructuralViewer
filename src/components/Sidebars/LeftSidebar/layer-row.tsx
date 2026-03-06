import React from 'react';
import classNames from 'classnames';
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
  const rootClassName = classNames(styles.layersRowRoot, {
    [styles.layersRowRootSelected]: isSelected,
    [styles.layersRowRootViewportHovered]: isHoveredFromViewport,
    [styles.layersRowRootHoverable]: !!onMouseEnter,
  });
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
        className={classNames(styles.layersRowLabel, {
          [styles.layersRowLabelMuted]: muted,
          [styles.layersRowLabelClickable]: !!onClickLabel,
        })}
        onClick={onClickLabel}
        title={label}
      >
        {icon ? (
          <span className={styles.layersRowLabelWithIcon}>
            <span
              className={classNames(styles.layersRowIcon, iconClassName)}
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
