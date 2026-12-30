// @waysnx/ui-kit re-exports a CURATED SUBSET of five focused libraries (not all
// 18). The remaining libraries are installed directly. See README "Aggregate
// Package". Keep this list in sync with the `dependencies` in package.json.
export * from '@waysnx/ui-core';
export * from '@waysnx/ui-form-builder';
export * from '@waysnx/ui-layout';
export * from '@waysnx/ui-feedback';
export * from '@waysnx/ui-grid-builder';

// Resolve the layout/data grid name collision explicitly.
export { Grid } from '@waysnx/ui-layout';
export { Grid as DataGrid } from '@waysnx/ui-grid-builder';
