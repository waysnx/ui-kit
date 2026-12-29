import { useLayoutEffect, useRef, useState } from 'react';
import type { TreeNode, TreeProps } from './Tree';
import type { Key } from './treeModel';

type Result = TreeNode[] | 'loading' | 'error';

export function useTreeData(data: TreeNode[], load: TreeProps['loadChildren']) {
  const [cache, setCache] = useState(() => ({ data, results: new Map<Key, Result>() }));
  const requests = useRef(new Map<Key, symbol>());
  useLayoutEffect(() => {
    if (cache.data !== data) setCache({ data, results: new Map() });
    return () => requests.current.clear();
  }, [data]);

  function save(key: Key, result: Result) {
    setCache(prev => ({ data, results: new Map(prev.data === data ? prev.results : []).set(key, result) }));
  }

  async function request(node: TreeNode) {
    if (!load || requests.current.has(node.value)) return;
    const token = Symbol();
    requests.current.set(node.value, token);
    save(node.value, 'loading');
    let result: Result;
    try {
      result = await load(node);
    } catch {
      result = 'error';
    }
    if (requests.current.get(node.value) === token) {
      requests.current.delete(node.value);
      save(node.value, result);
    }
  }

  const results = cache.data === data ? cache.results : new Map<Key, Result>();
  function merge(nodes: TreeNode[]): TreeNode[] {
    return nodes.map(node => {
      const result = results.get(node.value);
      // Only a completed request can turn an empty placeholder into a leaf.
      const options = node.options?.length ? node.options : Array.isArray(result) ? result : undefined;
      return options ? { ...node, options: merge(options), hasChildren: options.length > 0 } : node;
    });
  }
  return { nodes: results.size ? merge(data) : data, results, request };
}
