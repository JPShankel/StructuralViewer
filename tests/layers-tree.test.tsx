import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { LayersTree } from '../src/components/Sidebars/LeftSidebar/layers-tree';
import type { ScrollNode } from '../src/components/Sidebars/LeftSidebar/layers-tab.types';

describe('LayersTree', () => {
  const mockNodes: ScrollNode[] = [
    {
      type: 'model-header',
      key: 'model-1',
      modelId: 'model-1',
      modelName: 'Model A',
      open: true,
    },
    {
      type: 'entity-row',
      key: 'e1',
      modelId: 'model-1',
      entityId: 'e1',
      indent: 1,
    },
  ];

  it('renders all nodes when below virtualization threshold', () => {
    const renderNode = vi.fn((node: ScrollNode) => (
      <div data-testid={`node-${node.key}`}>{node.key}</div>
    ));
    render(<LayersTree nodes={mockNodes} renderNode={renderNode} />);

    expect(renderNode).toHaveBeenCalledWith(mockNodes[0]);
    expect(renderNode).toHaveBeenCalledWith(mockNodes[1]);
    expect(screen.getByTestId('node-model-1')).toBeTruthy();
    expect(screen.getByTestId('node-e1')).toBeTruthy();
  });

  it('calls renderNode with each node', () => {
    const renderNode = vi.fn((node: ScrollNode) => <span>{node.key}</span>);
    render(<LayersTree nodes={mockNodes} renderNode={renderNode} />);
    expect(renderNode).toHaveBeenCalledTimes(2);
  });

  it('renders empty list when nodes is empty', () => {
    const renderNode = vi.fn((node: ScrollNode) => <span>{node.key}</span>);
    const { container } = render(
      <LayersTree nodes={[]} renderNode={renderNode} />
    );
    expect(renderNode).not.toHaveBeenCalled();
    const inner = container.querySelector('[class*="layersTreeInner"]');
    expect(inner?.children.length).toBe(0);
  });

  it('applies className to scroll container', () => {
    const { container } = render(
      <LayersTree
        nodes={mockNodes}
        renderNode={(n) => <span>{n.key}</span>}
        className="custom-scroll"
      />
    );
    const scrollDiv = container.firstChild as HTMLElement;
    expect(scrollDiv.className).toContain('custom-scroll');
  });
});
