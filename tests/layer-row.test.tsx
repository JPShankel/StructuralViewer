import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import { LayerRow } from '../src/components/Sidebars/LeftSidebar/layer-row';

describe('LayerRow', () => {
  it('renders label and applies indent via padding', () => {
    const { container } = render(
      <LayerRow indent={0} label="Level 1" />
    );
    expect(container.textContent).toContain('Level 1');
    const root = container.firstChild as HTMLElement;
    expect(root.style.paddingLeft).toBe('8px');
  });

  it('applies indent to padding (8 + indent * 14)', () => {
    const { container } = render(
      <LayerRow indent={2} label="Nested" />
    );
    const root = container.firstChild as HTMLElement;
    expect(root.style.paddingLeft).toBe('36px');
  });

  it('renders right slot when provided', () => {
    render(
      <LayerRow
        indent={0}
        label="Entity"
        right={<button type="button">Eye</button>}
      />
    );
    expect(screen.getByRole('button', { name: 'Eye' })).toBeTruthy();
  });

  it('calls onClickLabel when label is clicked and clickable', () => {
    const onClickLabel = vi.fn();
    render(
      <LayerRow indent={0} label="Clickable" onClickLabel={onClickLabel} />
    );
    fireEvent.click(screen.getByTitle('Clickable'));
    expect(onClickLabel).toHaveBeenCalledTimes(1);
  });

  it('sets data-layer-key and data-layer-type', () => {
    const { container } = render(
      <LayerRow
        indent={0}
        label="Row"
        dataLayerKey="model:1:entity:e1"
        dataLayerType="entity-row"
      />
    );
    const root = container.firstChild as HTMLElement;
    expect(root.getAttribute('data-layer-key')).toBe('model:1:entity:e1');
    expect(root.getAttribute('data-layer-type')).toBe('entity-row');
  });

  it('calls onMouseEnter and onMouseLeave when provided', () => {
    const onMouseEnter = vi.fn();
    const onMouseLeave = vi.fn();
    const { container } = render(
      <LayerRow
        indent={0}
        label="Hoverable"
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      />
    );
    const root = container.firstChild as HTMLElement;
    fireEvent.mouseEnter(root);
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
    fireEvent.mouseLeave(root);
    expect(onMouseLeave).toHaveBeenCalledTimes(1);
  });

  it('renders icon and label text when icon provided', () => {
    const { container } = render(
      <LayerRow
        indent={0}
        label="With icon"
        icon={<span data-testid="icon">I</span>}
      />
    );
    expect(screen.getByTestId('icon')).toBeTruthy();
    expect(container.textContent).toContain('With icon');
  });
});
