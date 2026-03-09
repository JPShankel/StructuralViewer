import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import { ViewOptionsGroup } from '../src/components/Sidebars/LeftSidebar/view-options-group';

describe('ViewOptionsGroup', () => {
  it('renders trigger with "View Options" and shows children when open', () => {
    render(
      <ViewOptionsGroup>
        <div data-testid="content">Physical / Analytical</div>
      </ViewOptionsGroup>
    );
    expect(screen.getByText('View Options')).toBeTruthy();
    expect(screen.getByTestId('content')).toBeTruthy();
  });

  it('starts closed when defaultOpen is false', () => {
    render(
      <ViewOptionsGroup defaultOpen={false}>
        <div data-testid="content">Content</div>
      </ViewOptionsGroup>
    );
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('toggles content when trigger is clicked', () => {
    render(
      <ViewOptionsGroup defaultOpen={true}>
        <div data-testid="content">Content</div>
      </ViewOptionsGroup>
    );
    const trigger = screen.getByRole('button', { name: /view options/i });
    expect(screen.getByTestId('content')).toBeTruthy();

    fireEvent.click(trigger);
    expect(screen.queryByTestId('content')).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByTestId('content')).toBeTruthy();
  });

  it('sets aria-expanded on trigger', () => {
    render(
      <ViewOptionsGroup defaultOpen={true}>
        <span>Child</span>
      </ViewOptionsGroup>
    );
    const trigger = screen.getByRole('button', { name: /view options/i });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
