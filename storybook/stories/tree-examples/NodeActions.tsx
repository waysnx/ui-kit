import { useRef, useState } from 'react';
import { Tree, type TreeNode, type TreeProps } from '@waysnx/ui-core';

export const sampleTreeData: TreeNode[] = [
  {
    value: '1',
    name: 'Root',
    options: [
      {
        value: '1-1',
        name: 'Child 1',
        options: [
          { value: '1-1-1', name: 'Grandchild 1' },
          { value: '1-1-2', name: 'Grandchild 2' },
        ],
      },
      {
        value: '1-2',
        name: 'Child 2',
        options: [
          { value: '1-2-1', name: 'Grandchild 3' },
        ],
      },
    ],
  },
];

const paths = {
  Add: 'M12 4v16M4 12h16',
  Edit: 'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  Delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
};

// Remove the hidden predicate to allow Delete on the root as well.
const actions: TreeProps['actions'] = Object.entries(paths).map(([name, d]) => ({
  name, label: name, variant: name === 'Delete' ? 'destructive' : 'ghost',
  hidden: node => name === 'Delete' && node.value === '1',
  icon: <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
    <path d={d} />
  </svg>,
}));

export default function NodeActions({ data: initialData = sampleTreeData, ...props }: Partial<TreeProps> = {}) {
  const [data, setData] = useState(initialData);
  const [message, setMessage] = useState('');
  const next = useRef(1);
  return <>
    <Tree selectionMode="single" actionDisplay="hover" actions={actions} {...props} data={data} onNodeClick={({ node }) => setMessage('Selected ' + node.name)}
      onAction={({ action, node }) => {
        const name = action === 'Delete' ? '' : window.prompt(action, action === 'Edit' ? node.name : '')?.trim();
        if (action === 'Delete' ? !window.confirm('Delete ' + node.name + '?') : !name) return;
        const id = 'new-' + next.current++;
        function update(items: TreeNode[]): TreeNode[] {
          return items.flatMap(item => {
            if (item.value !== node.value) return item.options ? [{ ...item, options: update(item.options) }] : [item];
            if (action === 'Delete') return [];
            if (action === 'Edit') return [{ ...item, name: name! }];
            return [{ ...item, options: [...(item.options ?? []), { value: id, name: name! }] }];
          });
        }
        setData(update(data));
        setMessage(action + ' ' + node.name);
      }} />
    <output>{message}</output>
  </>;
}
