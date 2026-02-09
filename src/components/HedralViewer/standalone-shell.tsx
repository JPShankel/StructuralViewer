import React, { useEffect } from 'react';
import { ShellLayout } from './shell-layout';

export function StandaloneShell() {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const htmlStyle = document.documentElement.style;
    const bodyStyle = document.body.style;
    const previous = {
      htmlHeight: htmlStyle.height,
      bodyHeight: bodyStyle.height,
      bodyMargin: bodyStyle.margin,
    };

    // Standalone mode requires a full-height root for the 3-column layout.
    htmlStyle.height = '100%';
    bodyStyle.height = '100%';
    bodyStyle.margin = '0';

    return () => {
      htmlStyle.height = previous.htmlHeight;
      bodyStyle.height = previous.bodyHeight;
      bodyStyle.margin = previous.bodyMargin;
    };
  }, []);

  return <ShellLayout rootHeight="100vh" />;
}


