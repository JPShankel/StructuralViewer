import classNames from 'classnames';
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

  const buttonClass = classNames({
    [styles.copyButtonText]: variant === 'text',
    [styles.copyButtonTextCopied]: variant === 'text' && copied,
    [styles.copyButtonIconSmall]: variant === 'iconSmall',
    [styles.copyButtonIconSmallCopied]: variant === 'iconSmall' && copied,
    [styles.copyButtonIcon]: variant === 'icon',
    [styles.copyButtonIconCopied]: variant === 'icon' && copied,
  });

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
