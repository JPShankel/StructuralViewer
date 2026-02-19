import React from 'react';
import styles from './RightSidebar/right-sidebar.module.css';

export interface TextProps {
  children: React.ReactNode;
  mono?: boolean;
  title?: string;
}

export function Text({ children, mono = true, title }: TextProps) {
  return (
    <div className={mono ? styles.valueText : styles.valueTextInherit} title={title}>
      {children}
    </div>
  );
}
