/**
 * @file utils/treeUtils.ts
 * Tree/graph data manipulation utilities
 */

import type { VisNode } from '../types';

/**
 * Build a tree from a flat array of nodes using parentId references.
 */
export function buildTree(nodes: VisNode[]): VisNode[] {
  const map = new Map<string, VisNode & { children: VisNode[] }>();

  // First pass: create a map of all nodes with empty children arrays
  for (const node of nodes) {
    map.set(node.id, { ...node, children: [] });
  }

  const roots: VisNode[] = [];

  // Second pass: assign children to parents
  for (const node of map.values()) {
    if (node.parentId) {
      const parent = map.get(node.parentId);
      if (parent) {
        parent.children!.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  return roots;
}

/**
 * Flatten a nested tree into a flat array.
 */
export function flattenTree(nodes: VisNode[]): VisNode[] {
  const result: VisNode[] = [];

  function traverse(node: VisNode): void {
    result.push(node);
    if (node.children) {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }

  for (const node of nodes) {
    traverse(node);
  }

  return result;
}

/**
 * Find a node by id in a flat array.
 */
export function findNodeById(nodes: VisNode[], id: string): VisNode | undefined {
  return nodes.find((n) => n.id === id);
}

/**
 * Get all descendant ids of a node.
 */
export function getDescendantIds(nodes: VisNode[], nodeId: string): string[] {
  const children = new Map<string, string[]>();
  for (const node of nodes) {
    if (!node.parentId) continue;
    const ids = children.get(node.parentId) ?? [];
    ids.push(node.id);
    children.set(node.parentId, ids);
  }
  const result: string[] = [];
  const seen = new Set([nodeId]);
  const stack = [...(children.get(nodeId) ?? [])].reverse();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    stack.push(...[...(children.get(id) ?? [])].reverse());
  }
  return result;
}

/**
 * Get all ancestor ids of a node (from root to direct parent).
 */
export function getAncestorIds(nodes: VisNode[], nodeId: string): string[] {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const seen = new Set([nodeId]);
  const ancestors: string[] = [];
  let current = byId.get(nodeId);
  while (current?.parentId && !seen.has(current.parentId)) {
    seen.add(current.parentId);
    ancestors.unshift(current.parentId);
    current = byId.get(current.parentId);
  }
  return ancestors;
}

/**
 * Get the depth of a node (0 = root).
 */
export function getNodeDepth(nodes: VisNode[], nodeId: string): number {
  return getAncestorIds(nodes, nodeId).length;
}

/**
 * Reparent a node: move it under a new parent.
 * Returns a new flat array with updated parentIds.
 */
export function reparentNode(
  nodes: VisNode[],
  nodeId: string,
  newParentId: string | null
): VisNode[] {
  if (!nodes.some(n => n.id === nodeId) || (newParentId !== null &&
    (!nodes.some(n => n.id === newParentId) || newParentId === nodeId || getAncestorIds(nodes, newParentId).includes(nodeId)))) return nodes;
  return nodes.map((n) =>
    n.id === nodeId ? { ...n, parentId: newParentId ?? undefined } : n
  );
}

/**
 * Toggle expand/collapse on a node.
 */
export function toggleNodeExpanded(nodes: VisNode[], nodeId: string): VisNode[] {
  return nodes.map((n) =>
    n.id === nodeId ? { ...n, expanded: n.expanded === false } : n
  );
}

/**
 * Expand all nodes.
 */
export function expandAll(nodes: VisNode[]): VisNode[] {
  return nodes.map((n) => ({ ...n, expanded: true }));
}

/**
 * Collapse all nodes.
 */
export function collapseAll(nodes: VisNode[]): VisNode[] {
  return nodes.map((n) => ({ ...n, expanded: false }));
}

/**
 * Get the visible nodes given the current expanded state.
 * A node is visible if all its ancestors are expanded (or it is the root).
 */
export function getVisibleNodes(nodes: VisNode[]): VisNode[] {
  const children = new Map<string, VisNode[]>();
  const roots: VisNode[] = [];
  for (const node of nodes) {
    if (!node.parentId) roots.push(node);
    else {
      const siblings = children.get(node.parentId) ?? [];
      siblings.push(node);
      children.set(node.parentId, siblings);
    }
  }
  const visible = new Set<string>();
  const queue = [...roots];
  while (queue.length) {
    const node = queue.pop()!;
    if (visible.has(node.id)) continue;
    visible.add(node.id);
    if (node.expanded !== false) queue.push(...(children.get(node.id) ?? []));
  }
  return nodes.filter(node => visible.has(node.id));
}

/**
 * Search nodes by query string (checks label, subtitle, data fields).
 */
export function searchNodes(nodes: VisNode[], query: string): VisNode[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  return nodes.filter(
    (n) =>
      n.label.toLowerCase().includes(q) ||
      n.subtitle?.toLowerCase().includes(q)
  );
}
