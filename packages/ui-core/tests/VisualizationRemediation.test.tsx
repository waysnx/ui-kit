import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { TreeNode } from '../../ui-visualization/src/components/TreeNode/TreeNode';
import { useVisualization } from '../../ui-visualization/src/hooks/useVisualization';
import { getAncestorIds, getDescendantIds, getVisibleNodes, reparentNode, toggleNodeExpanded } from '../../ui-visualization/src/utils/treeUtils';

vi.mock('@waysnx/ui-i18n', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(cleanup);
const nodes = [{ id: 'a', label: 'Root' }, { id: 'b', label: 'Child', parentId: 'a' }];

describe('visualization interactions', () => {
  it('prevents cyclic reparenting and handles collapsed default nodes', () => {
    expect(reparentNode(nodes, 'a', 'b')).toBe(nodes);
    expect(getAncestorIds(nodes, 'b')).toEqual(['a']);
    expect(getDescendantIds(nodes, 'a')).toEqual(['b']);
    expect(getVisibleNodes(toggleNodeExpanded(nodes, 'a')).map(n => n.id)).toEqual(['a']);
    const cycle = [{ ...nodes[0], parentId: 'b' }, nodes[1]];
    expect(getAncestorIds(cycle, 'a')).toEqual(['b']);
    expect(getDescendantIds(cycle, 'a')).toEqual(['b']);
  });

  it('updates when application nodes change', () => {
    const { result, rerender } = renderHook(({ data }) => useVisualization(data), { initialProps: { data: nodes } });
    rerender({ data: [{ id: 'c', label: 'New' }] });
    expect(result.current.nodes[0].id).toBe('c');
  });

  it('moves keyboard focus without selecting or toggling on child controls', () => {
    const click = vi.fn(), toggle = vi.fn();
    const layout = { ...nodes[0], x: 0, y: 0, width: 100, height: 40 };
    render(<div className="wx-vis-canvas" role="tree">
      <TreeNode node={layout} hasChildren onClick={click} onToggleExpand={toggle} />
      <TreeNode node={{ ...layout, ...nodes[1] }} onClick={click} />
    </div>);
    const root = screen.getByRole('treeitem', { name: 'Root' });
    const child = screen.getByRole('treeitem', { name: 'Child' });
    root.focus();
    fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(child);
    expect(click).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    expect(click).not.toHaveBeenCalled();
    fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(toggle).toHaveBeenCalledWith('a');
  });
});
