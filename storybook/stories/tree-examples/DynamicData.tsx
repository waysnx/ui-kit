import { useState } from 'react';
import { Tree, type TreeNode, type TreeProps } from '@waysnx/ui-core';

export const departments: TreeNode[] = [{ value: 1, name: 'Departments', hasChildren: true }];

export default function DynamicData({ data: initialData = departments, ...props }: Partial<TreeProps> = {}) {
  const [data, setData] = useState(initialData);
  return <>
    <button onClick={() => setData([{ value: 2, name: 'Replacement' }])}>Replace data</button>
    <button onClick={() => setData([...initialData])}>Reset</button>
    <Tree {...props} data={data} loadChildren={async () => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return [{ name: 'Finance', value: 3 }, { name: 'Sales', value: 4 }];
    }} />
  </>;
}
