import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import {
  EyeIcon,
  GroupChevron,
  LayersIconButton,
} from '../src/components/Sidebars/LeftSidebar/layers-tree-primitives';

describe('EyeIcon', () => {
  it('renders an svg with aria-hidden', () => {
    const { container } = render(<EyeIcon off={false} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders circle when off is false', () => {
    const { container } = render(<EyeIcon off={false} />);
    expect(container.querySelector('circle')).toBeTruthy();
  });

  it('renders line path when off is true', () => {
    const { container } = render(<EyeIcon off={true} />);
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBeGreaterThanOrEqual(1);
  });
});

describe('LayersIconButton', () => {
  it('renders children and uses title as accessible name', () => {
    render(
      <LayersIconButton title="Toggle visibility" onClick={() => {}}>
        <span data-testid="child">Icon</span>
      </LayersIconButton>
    );
    const btn = screen.getByTitle('Toggle visibility');
    expect(btn).toBeTruthy();
    expect(screen.getByTestId('child')).toBeTruthy();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(
      <LayersIconButton title="Click me" onClick={onClick}>
        Click
      </LayersIconButton>
    );
    fireEvent.click(screen.getByTitle('Click me'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when disabled', () => {
    const onClick = vi.fn();
    render(
      <LayersIconButton title="Disabled" onClick={onClick} disabled>
        Click
      </LayersIconButton>
    );
    const btn = screen.getByTitle('Disabled');
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('GroupChevron', () => {
  it('renders an svg with aria-hidden', () => {
    const { container } = render(<GroupChevron open={true} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders path with open direction when open is true', () => {
    const { container } = render(<GroupChevron open={true} />);
    const path = container.querySelector('path');
    expect(path?.getAttribute('d')).toContain('M6 9');
  });

  it('renders path with closed direction when open is false', () => {
    const { container } = render(<GroupChevron open={false} />);
    const path = container.querySelector('path');
    expect(path?.getAttribute('d')).toContain('M9 6');
  });
});
