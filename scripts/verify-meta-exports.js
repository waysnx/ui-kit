// Run after building the workspace.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const meta = path.resolve(__dirname, '../packages/ui-kit-meta');
const requireFromMeta = createRequire(path.join(meta, 'package.json'));
const kit = requireFromMeta('@waysnx/ui-kit');
assert.equal(kit.Grid, requireFromMeta('@waysnx/ui-layout').Grid);
assert.equal(kit.DataGrid, requireFromMeta('@waysnx/ui-grid-builder').Grid);
const css = requireFromMeta.resolve('@waysnx/ui-kit/styles.css');
for (const match of fs.readFileSync(css, 'utf8').matchAll(/@import\s+"([^"]+)"/g)) {
  requireFromMeta.resolve(match[1]);
}
execFileSync(process.execPath, ['--input-type=module', '-e', `
  import assert from 'node:assert/strict';
  import { Grid, DataGrid } from '@waysnx/ui-kit';
  import { Grid as LayoutGrid } from '@waysnx/ui-layout';
  import { Grid as TableGrid } from '@waysnx/ui-grid-builder';
  assert.equal(Grid, LayoutGrid);
  assert.equal(DataGrid, TableGrid);
`], { cwd: meta, stdio: 'inherit' });

const ts = requireFromMeta('../ui-core/node_modules/typescript');
const temp = fs.mkdtempSync(path.join(meta, 'verify-exports-'));
try {
  const source = `import { Grid, DataGrid, type GridProps, type DataGridProps } from '@waysnx/ui-kit';
    const layout: GridProps = { children: 'content' };
    const table: DataGridProps = { data: [], columns: [] };
    void [Grid, DataGrid, layout, table];`;
  for (const ext of ['mts', 'cts']) fs.writeFileSync(path.join(temp, 'consumer.' + ext), source);
  for (const [module, moduleResolution, files] of [
    [ts.ModuleKind.NodeNext, ts.ModuleResolutionKind.NodeNext, ['mts', 'cts']],
    [ts.ModuleKind.ESNext, ts.ModuleResolutionKind.Bundler, ['mts']],
  ]) {
    const program = ts.createProgram(files.map(ext => path.join(temp, 'consumer.' + ext)), {
      module, moduleResolution, target: ts.ScriptTarget.ES2022,
      strict: true, noEmit: true, skipLibCheck: false, esModuleInterop: true,
    });
    const errors = ts.getPreEmitDiagnostics(program);
    if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: () => meta, getCanonicalFileName: f => f, getNewLine: () => '\n',
    }));
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
console.log('Meta-package ESM, CommonJS, strict TypeScript and CSS exports OK.');
