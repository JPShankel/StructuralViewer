import React from 'react';
import styles from '../Shared/sidebar.module.css';

export { EyeIcon } from '../Shared/icons/eye-icon';
export { GroupChevron } from '../Shared/icons/group-chevron';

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
