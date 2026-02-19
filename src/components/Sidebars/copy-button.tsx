import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import styles from './copy-button.module.css';

export interface CopyButtonProps {
  value: string;
  label?: string;
  variant?: 'icon' | 'text';
}

export function CopyButton({ value, label = 'value', variant = 'icon' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), variant === 'text' ? 1200 : 2000);
    } catch {
      // Clipboard may not be available in some embed scenarios
    }
  };

  const title = copied ? 'Copied!' : (variant === 'text' ? `Copy ${label}` : 'Copy value');
  const isIcon = variant === 'icon';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={
        isIcon
          ? copied
            ? `${styles.copyButtonIcon} ${styles.copyButtonIconCopied}`
            : styles.copyButtonIcon
          : copied
            ? `${styles.copyButtonText} ${styles.copyButtonTextCopied}`
            : styles.copyButtonText
      }
      title={title}
    >
      {isIcon ? (
        copied ? <Check className={styles.copyIcon} /> : <Copy className={styles.copyIcon} />
      ) : (
        copied ? 'Copied' : 'Copy'
      )}
    </button>
  );
}
