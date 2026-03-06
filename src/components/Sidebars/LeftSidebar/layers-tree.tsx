import React, { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { getNodeHeight, VIRTUALIZATION_THRESHOLD } from './layers-tab.util';
import type { ScrollNode } from './layers-tab.types';
import styles from '../Shared/sidebar.module.css';

export interface LayersTreeProps {
  nodes: ScrollNode[];
  renderNode: (node: ScrollNode) => React.ReactNode;
  className?: string;
}

/**
 * Renders a flat list of tree nodes with optional virtualization.
 * Tree structure and event handling are supplied via nodes and renderNode.
 */
export function LayersTree({ nodes, renderNode, className }: LayersTreeProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const useVirtualization = nodes.length > VIRTUALIZATION_THRESHOLD;

  const virtualizer = useVirtualizer({
    count: nodes.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: (index) => getNodeHeight(nodes[index]),
    getItemKey: (index) => nodes[index].key,
  });

  return (
    <div ref={scrollContainerRef} className={className ?? styles.layersTreeScroll}>
      {useVirtualization ? (
        <div
          className={styles.layersTreeInner}
          style={{
            height: virtualizer.getTotalSize(),
            position: 'relative',
            width: '100%',
          }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const node = nodes[virtualRow.index];
            return (
              <div
                key={node.key}
                ref={virtualizer.measureElement}
                data-layer-index={virtualRow.index}
                data-index={virtualRow.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  minHeight: getNodeHeight(node),
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {renderNode(node)}
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.layersTreeInner}>
          {nodes.map((node) => (
            <div
              key={node.key}
              style={{
                minHeight: getNodeHeight(node),
              }}
            >
              {renderNode(node)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
