import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Grid, type GridDataLoader, type GridQuery } from '@waysnx/ui-grid-builder';

const meta = {
  title: 'Components/DataGrid',
  component: Grid,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Grid>;
export default meta;
type Story = StoryObj<typeof meta>;

const records = [
  { id: 'a', name: 'Alice', score: 20 }, { id: 'b', name: 'Bob', score: 1 },
  { id: 'c', name: 'Carol', score: 12 }, { id: 'd', name: 'David', score: 8 },
  { id: 'e', name: 'Eve', score: 3 }, { id: 'f', name: 'Frank', score: 15 },
];
const columns = [{ key: 'name', title: 'Name' }, { key: 'score', title: 'Score', type: 'number' as const }];
const loadData: GridDataLoader = async (query, { signal }) => {
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new Error('Aborted')); return; }
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 150);
    function abort() { clearTimeout(timer); reject(new Error('Aborted')); }
    signal.addEventListener('abort', abort, { once: true });
  });
  let rows = records.filter(row => {
    if (query.globalFilter && !Object.values(row).some(value => String(value).toLowerCase().includes(query.globalFilter.toLowerCase()))) return false;
    return query.columnFilters.every(({ id, value }) => {
      const text = String(row[id as keyof typeof row] ?? '').toLowerCase();
      const search = value.value.toLowerCase();
      return value.operator === 'equals' ? text === search : value.operator === 'startsWith'
        ? text.startsWith(search) : value.operator === 'endsWith' ? text.endsWith(search) : text.includes(search);
    });
  });
  rows = [...rows].sort((a, b) => {
    for (const { id, desc } of query.sorting) {
      const left = a[id as keyof typeof a], right = b[id as keyof typeof b];
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right : String(left).localeCompare(String(right));
      if (comparison) return desc ? -comparison : comparison;
    }
    return 0;
  });
  const { pageIndex, pageSize } = query.pagination;
  return { data: rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize), totalCount: rows.length };
};

function ServerExample() {
  const [query, setQuery] = useState<GridQuery>({
    pagination: { pageIndex: 0, pageSize: 3 }, sorting: [], columnFilters: [], globalFilter: '',
  });
  const [selected, setSelected] = useState<string[]>([]);
  return <>
    <Grid columns={columns} serverSide query={query} onQueryChange={setQuery} loadData={loadData}
      showGlobalFilter showRowSelection pageSizeOptions={[3, 6]}
      onSelectionChange={rows => setSelected(rows.map(row => row.name))} />
    <p>Selected records: {selected.join(', ') || 'None'}</p>
  </>;
}
export const ServerSide: Story = { render: () => <ServerExample /> };
export const ClientSide: Story = {
  render: () => <Grid columns={columns} data={records} pageSize={3} pageSizeOptions={[3, 6]} showGlobalFilter showRowSelection />,
};
