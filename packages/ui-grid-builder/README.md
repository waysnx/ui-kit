# @waysnx/ui-grid-builder

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — dynamic grid layout builder with drag-drop.

Data grid component from WaysNX — sortable, filterable, paginated grid with column types and actions.

## Installation

```bash
npm install @waysnx/ui-grid-builder @waysnx/ui-i18n@^1.1.0
```

Requires `react` and `react-dom` (>=18) and `@tanstack/react-table` (^8) as peer dependencies.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-grid-builder/dist/index.css";
```

## Overview

`@waysnx/ui-grid-builder` provides a configurable data grid with sorting, filtering, pagination, typed columns, and row actions. It can be driven directly through props or built from a grid schema.

## Exports

- `Grid` — the data grid component
- `schemaToGridConfig` — converts a grid schema into grid configuration
- Types: `GridProps`, `GridColumn`, `GridAction`, `GridColumnType`, `GridSchema`, `GridConfig`, and related configuration types

See the documentation site for the complete, authoritative export and prop reference.

## Usage

```tsx
import { Grid } from "@waysnx/ui-grid-builder";

const columns = [
  { key: "name", title: "Name" },
  { key: "email", title: "Email" },
];

const data = [
  { name: "Ada", email: "ada@example.com" },
];

export function Example() {
  return <Grid columns={columns} data={data} />;
}
```

## Server-side queries and selection

Set `serverSide` when the data contains one page. Sorting and filtering then
operate on the server. `onQueryChange` receives pagination, sorting, column
filters and the global filter together. Sorting or filtering resets the page
index to zero. The existing `onPageFetch` callback remains available for
pagination changes.

```tsx
import { useState } from 'react';
import { Grid, type GridQuery, type GridDataLoader } from '@waysnx/ui-grid-builder';

const loadData: GridDataLoader = async (query, { signal }) => {
  const response = await fetch('/api/people?' + new URLSearchParams({
    query: JSON.stringify(query),
  }), { signal });
  if (!response.ok) throw new Error('Unable to load people');
  return response.json(); // { data: [...], totalCount: number }
};

function People() {
  const [query, setQuery] = useState<GridQuery>({
    pagination: { pageIndex: 0, pageSize: 10 },
    sorting: [], columnFilters: [], globalFilter: '',
  });
  return <Grid columns={columns} serverSide query={query} onQueryChange={setQuery}
    loadData={loadData} showGlobalFilter showRowSelection
    getRowId={row => String(row.id)}
    onSelectionChange={selected => console.log(selected)} />;
}
```

Keep `loadData` stable across renders. Superseded requests are aborted and
late results are ignored. Failed requests show a retry action. Alternatively,
provide `data` and `totalCount` and fetch in `onQueryChange`, guarding stale
responses in your application.

Selection follows unique record IDs across sorting and server pages. By
default the grid uses `row.id`; supply `getRowId` when your key differs.
Server rows without a stable ID cannot be selected. Selected records persist
across server pages until cleared or deselected, including records absent
from the current page. Refreshed records replace their cached values when
seen again. Clear the selection when changing to a different dataset.
Local grids retain their existing client-side sorting and filtering.

## Documentation

Full component and API reference: https://uikit.waysnx.tech
# Grid locale and sorting

Date and number cells use the translation provider's locale by default. Set
the Grid `locale` prop to override it. Date columns accept `dateTimeOptions`
for Intl formatting when `dateFormat` is omitted. Existing format tokens are
supported, including localized month and weekday names. ISO date-only strings
are treated as calendar dates in every time zone.

Sortable headers contain keyboard-accessible buttons and expose `aria-sort`.
For controlled queries, apply the next value from `onQueryChange` to update
the Grid. Sorting and filtering reset the page index to zero.
