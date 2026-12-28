import { useMemo } from 'react';
import { Tree, type TreeNode, type TreeProps } from '@waysnx/ui-core';
import { DepartmentIcon } from './DepartmentIcon';

function withDemoIcons(nodes: TreeNode[]): TreeNode[] {
  return nodes.map(node => ({
    ...node,
    icon: node.icon ?? <DepartmentIcon document={!node.options?.length} />,
    options: node.options && withDemoIcons(node.options),
  }));
}

export function DefaultTree(args: TreeProps) {
  const data = useMemo(() => withDemoIcons(args.data), [args.data]);
  return <Tree key={String(args.defaultExpandAll)} {...args} data={data} />;
}
