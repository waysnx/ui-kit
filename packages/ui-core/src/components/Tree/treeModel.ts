import type { TreeNode, TreeProps } from './Tree';

export type Key = TreeNode['value'];
export const identity = (key: Key) => typeof key + ':' + key;
export const keys = (value: TreeProps['value']) =>
  new Set(value == null ? [] : Array.isArray(value) ? value : [value]);

export function flatten(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap(node => [node, ...flatten(node.options ?? [])]);
}

export function filterTree(nodes: TreeNode[], query: string): TreeNode[] {
  if (!query) return nodes;
  return nodes.flatMap(node => {
    const options = filterTree(node.options ?? [], query);
    return options.length || node.name.toLocaleLowerCase().includes(query)
      ? [{ ...node, options }] : [];
  });
}

// Aggregate only eligible descendants. A disabled branch retains its own checks.
export function selection(nodes: TreeNode[], selected: Set<Key>, cascade: boolean) {
  const checked = new Set<Key>();
  const mixed = new Set<Key>();
  function visit(node: TreeNode, inherited: boolean): boolean {
    const own = selected.has(node.value);
    const active = own || (inherited && !node.disabled);
    const eligible = (node.options ?? []).filter(child =>
      visit(child, cascade && active) && !child.disabled);
    if (cascade && eligible.length) {
      if (eligible.every(child => checked.has(child.value))) checked.add(node.value);
      else if (eligible.some(child => checked.has(child.value) || mixed.has(child.value))) mixed.add(node.value);
    } else if (own || (active && node.selectable !== false)) checked.add(node.value);
    return !!eligible.length || node.selectable !== false;
  }
  nodes.forEach(node => visit(node, false));
  return { checked, mixed };
}

export function toggle(nodes: TreeNode[], target: Key, checked: Set<Key>, cascade: boolean) {
  const next = new Set(checked);
  const remove = checked.has(target);
  function update(node: TreeNode) {
    if (node.disabled) return;
    if (node.selectable !== false) {
      if (remove) next.delete(node.value);
      else next.add(node.value);
    }
    if (cascade) node.options?.forEach(update);
  }
  function find(node: TreeNode): boolean {
    if (node.value === target) {
      update(node);
      return true;
    }
    if (node.options?.some(find)) {
      // Recompute checked ancestors from their children after a partial change.
      if (cascade) next.delete(node.value);
      return true;
    }
    return false;
  }
  nodes.some(find);
  return selection(nodes, next, cascade).checked;
}

export function withChecks(nodes: TreeNode[], checked: Set<Key>): TreeNode[] {
  return nodes.map(node => ({
    ...node, checked: checked.has(node.value),
    ...(node.options && { options: withChecks(node.options, checked) }),
  }));
}
