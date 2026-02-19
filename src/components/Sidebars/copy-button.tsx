import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import styles from './copy-button.module.css';

export interface CopyButtonProps {
  value: string;
  label?: string;
  variant?: 'icon' | 'iconSmall' | 'text';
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
  const isIcon = variant === 'icon' || variant === 'iconSmall';
  const isSmall = variant === 'iconSmall';

  const buttonClass =
    variant === 'text'
      ? copied
        ? `${styles.copyButtonText} ${styles.copyButtonTextCopied}`
        : styles.copyButtonText
      : isSmall
        ? copied
          ? `${styles.copyButtonIconSmall} ${styles.copyButtonIconSmallCopied}`
          : styles.copyButtonIconSmall
        : copied
          ? `${styles.copyButtonIcon} ${styles.copyButtonIconCopied}`
          : styles.copyButtonIcon;

  const iconClass = isSmall ? styles.copyIconSmall : styles.copyIcon;

  return (
    <button type="button" onClick={handleClick} className={buttonClass} title={title}>
      {isIcon ? (
        copied ? <Check className={iconClass} /> : <Copy className={iconClass} />
      ) : (
        copied ? 'Copied' : 'Copy'
      )}
    </button>
  );
}
