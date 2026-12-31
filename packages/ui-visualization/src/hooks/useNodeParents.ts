import { useMemo } from 'react';
import type { VisNode } from '../types';

/** Index parent IDs once per node update for constant-time child checks. */
export function useNodeParents(nodes: VisNode[]): ReadonlySet<string> {
  return useMemo(() => {
    const parents = new Set<string>();
    for (const node of nodes) {
      if (node.parentId != null) parents.add(node.parentId);
    }
    return parents;
  }, [nodes]);
}
