/**
 * Unified shared styles for the left sidebar and its tab content.
 * All values derive from sidebarTheme for consistent appearance.
 */

import type { CSSProperties } from 'react';

/** Hex for Three.js scene background; matches app --background (oklch(0.2223 0.0060 271.1393)). */
export const VIEWPORT_BACKGROUND_HEX = '#0b0f17';

export const sidebarTheme = {
  background: 'oklch(0.2011 0.0039 286.0396)',
  foreground: 'oklch(0.9551 0 0)',
  mutedForeground: 'oklch(0.9551 0 0 / 0.7)',
  border: 'oklch(0.3289 0.0092 268.3843)',
  borderSubtle: 'oklch(0.3289 0.0092 268.3843 / 0.2)',
  borderStrong: 'oklch(0.3289 0.0092 268.3843 / 0.5)',
  /** Light border (foreground tint) for emphasis on dark background. */
  borderLight: 'oklch(0.9551 0 0 / 0.10)',
  accent: 'oklch(0.2940 0.0130 272.9312)',
  accentSoft: 'oklch(0.3251 0.0214 296.6456 / 0.3)',
  accentSofter: 'oklch(0.3251 0.0214 296.6456 / 0.15)',
  accentHover: 'oklch(0.3251 0.0214 296.6456 / 0.5)',
  primary: 'oklch(0.702 0.183 293.541)',
  /** Bright background for selected layer/entity row in the options tree. */
  selectedRowBackground: 'oklch(0.702 0.183 293.541 / 0.28)',
  destructive: 'oklch(0.577 0.245 27.325)',
  appBackground: 'oklch(0.2223 0.0060 271.1393)',
  /** Viewport/canvas background; matches app so viewport blends with rest of UI. */
  viewportBackground: 'oklch(0.2223 0.0060 271.1393)',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  radius: 10,
  padding: 8,
};

export const leftSidebarBorder = `1px solid ${sidebarTheme.borderSubtle}`;
export const leftSidebarBorderStrong = `1px solid ${sidebarTheme.borderStrong}`;

export const leftSidebarSectionTitle: CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: 0.8,
  color: sidebarTheme.mutedForeground,
  marginBottom: 8,
};

export const leftSidebarLabel: CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: sidebarTheme.mutedForeground,
  marginBottom: 6,
};

export const leftSidebarLabelSmall: CSSProperties = {
  fontSize: 10,
  fontWeight: 600,
  color: sidebarTheme.mutedForeground,
  marginBottom: 4,
};

export const leftSidebarLabelTiny: CSSProperties = {
  fontSize: 9,
  textTransform: 'uppercase',
  letterSpacing: 1,
  color: sidebarTheme.mutedForeground,
  marginBottom: 6,
  fontWeight: 500,
};

export const leftSidebarHelp: CSSProperties = {
  fontSize: 12,
  color: sidebarTheme.mutedForeground,
  lineHeight: 1.45,
};

export const leftSidebarKv: CSSProperties = {
  fontSize: 12,
  color: sidebarTheme.mutedForeground,
  lineHeight: 1.5,
};

export const leftSidebarWebModeNote: CSSProperties = {
  fontSize: 10,
  color: sidebarTheme.mutedForeground,
  marginBottom: 10,
  padding: '6px 8px',
  borderRadius: 6,
  background: sidebarTheme.accent,
  border: leftSidebarBorderStrong,
};

export const leftSidebarButtonBase: CSSProperties = {
  width: '100%',
  height: 32,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border: leftSidebarBorder,
  cursor: 'pointer',
  color: sidebarTheme.foreground,
  background: sidebarTheme.accent,
};

export const leftSidebarButtonPrimary: CSSProperties = {
  ...leftSidebarButtonBase,
  background: sidebarTheme.primary,
  color: 'oklch(0.99 0 0)',
  border: 'none',
};

export const leftSidebarButtonSecondary: CSSProperties = {
  ...leftSidebarButtonBase,
  background: sidebarTheme.accent,
};

export const leftSidebarButtonOutline: CSSProperties = {
  ...leftSidebarButtonBase,
  background: 'transparent',
};

export const leftSidebarButtonDestructive: CSSProperties = {
  ...leftSidebarButtonBase,
  border: 'none',
  color: 'oklch(0.99 0 0)',
  background: sidebarTheme.destructive,
};

export const leftSidebarButtonDisabled: CSSProperties = {
  opacity: 0.6,
  cursor: 'not-allowed',
};

export const leftSidebarButtonSmall: CSSProperties = {
  width: '100%',
  height: 28,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 10,
  fontFamily: 'inherit',
  borderRadius: 6,
  border: 'none',
  cursor: 'pointer',
  color: 'oklch(0.99 0 0)',
  background: sidebarTheme.primary,
};

export const leftSidebarInput: CSSProperties = {
  width: '100%',
  height: 32,
  padding: '0 8px',
  fontSize: 12,
  fontFamily: 'inherit',
  borderRadius: 6,
  border: leftSidebarBorder,
  background: sidebarTheme.accent,
  color: sidebarTheme.foreground,
  boxSizing: 'border-box',
};

export const leftSidebarTextarea: CSSProperties = {
  width: '100%',
  minHeight: 120,
  maxHeight: 200,
  padding: 8,
  fontSize: 12,
  fontFamily: 'monospace',
  borderRadius: 6,
  border: leftSidebarBorder,
  background: sidebarTheme.accent,
  color: sidebarTheme.foreground,
  resize: 'none',
  boxSizing: 'border-box',
};

export const leftSidebarTextareaOutput: CSSProperties = {
  ...leftSidebarTextarea,
  minHeight: 150,
  maxHeight: 300,
  background: `${sidebarTheme.accent}80`,
};

export const leftSidebarTextareaSmall: CSSProperties = {
  width: '100%',
  minHeight: 80,
  maxHeight: 150,
  padding: 6,
  fontSize: 9,
  fontFamily: 'monospace',
  borderRadius: 6,
  border: leftSidebarBorder,
  background: `${sidebarTheme.accent}80`,
  color: sidebarTheme.foreground,
  resize: 'none',
  boxSizing: 'border-box',
};

export const leftSidebarCollapsibleTrigger: (height?: number) => CSSProperties = (height = 28) => ({
  width: '100%',
  height,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 8px',
  background: 'transparent',
  border: 'none',
  color: sidebarTheme.foreground,
  fontSize: 12,
  cursor: 'pointer',
  borderRadius: 6,
});

export const leftSidebarPill: CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 999,
  border: leftSidebarBorder,
  background: sidebarTheme.accent,
  fontSize: 11,
  color: sidebarTheme.mutedForeground,
  marginRight: 6,
  marginBottom: 6,
};

export const leftSidebarCheckboxRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  marginTop: 8,
};

export const leftSidebarCheckbox: CSSProperties = {
  width: 14,
  height: 14,
  accentColor: sidebarTheme.primary,
};

/** Small icon-only button (e.g. edit/delete in a list row) */
export const leftSidebarIconButton: CSSProperties = {
  width: 22,
  height: 22,
  borderRadius: 4,
  border: leftSidebarBorder,
  background: 'transparent',
  color: sidebarTheme.mutedForeground,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

/** Slightly larger icon button (e.g. add button in header) */
export const leftSidebarIconButtonLarge: CSSProperties = {
  ...leftSidebarIconButton,
  width: 28,
  height: 28,
  borderRadius: 6,
  border: leftSidebarBorder,
  background: sidebarTheme.accentSoft,
  color: sidebarTheme.foreground,
};

/** Clickable list row (e.g. view item) */
export const leftSidebarListRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 8px',
  borderRadius: 6,
  border: leftSidebarBorder,
  background: 'transparent',
  cursor: 'pointer',
  marginBottom: 4,
};

/** Label/text inside a list row (flex, truncate) */
export const leftSidebarListRowLabel: CSSProperties = {
  flex: 1,
  minWidth: 0,
  fontSize: 12,
  color: sidebarTheme.foreground,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/** Empty state message in a list */
export const leftSidebarEmptyState: CSSProperties = {
  fontSize: 12,
  color: sidebarTheme.mutedForeground,
  textAlign: 'center',
  padding: '24px 12px',
};

/** Header row with optional spacer and trailing action (e.g. section with add button) */
export const leftSidebarHeaderRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  marginBottom: 8,
};

/** Scrollable list container */
export const leftSidebarListContainer: CSSProperties = {
  flex: 1,
  minHeight: 0,
  overflow: 'auto',
};

/** Default padding for tab content area */
export const leftSidebarTabContentPadding = '12px 8px 16px';

/** Default gap between sections in tab content */
export const leftSidebarTabContentGap = 12;
