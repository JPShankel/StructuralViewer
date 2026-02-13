/**
 * Unified shared styles for the left sidebar and its tab content.
 * All values derive from sidebarTheme for consistent appearance.
 */

import type { CSSProperties } from 'react';
import { sidebarTheme } from './sidebar-theme';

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

/** Modal overlay (fixed, dimmed background) */
export const leftSidebarDialogOverlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.4)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

/** Modal panel (dialog box) */
export const leftSidebarDialog: CSSProperties = {
  background: sidebarTheme.appBackground,
  border: leftSidebarBorder,
  borderRadius: 10,
  padding: 16,
  minWidth: 260,
  boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
};

/** Dialog title text */
export const leftSidebarDialogTitle: CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: sidebarTheme.foreground,
};

/** Row of actions at bottom of dialog */
export const leftSidebarDialogButtonRow: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 8,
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
