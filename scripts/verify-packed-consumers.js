// Run after building the workspace. Requires pnpm and npm registry access.
// All installs happen in a temporary directory outside the workspace.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execSync, execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const packages = path.join(root, 'packages');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'waysnx-consumers-'));
const run = (command, cwd, env = process.env) =>
  execSync(command, { cwd, env, stdio: 'inherit' });

try {
  const tarballs = new Map();
  for (const folder of fs.readdirSync(packages)) {
    const dir = path.join(packages, folder);
    const manifest = path.join(dir, 'package.json');
    if (!fs.existsSync(manifest)) continue;
    const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (pkg.private) continue;
    const dest = path.join(temp, 'packs', folder);
    fs.mkdirSync(dest, { recursive: true });
    run(process.platform === 'win32'
      ? 'pnpm pack --pack-destination "%WAYSNX_DEST%"'
      : 'pnpm pack --pack-destination "$WAYSNX_DEST"', dir, { ...process.env, WAYSNX_DEST: dest });
    const files = fs.readdirSync(dest).filter(f => f.endsWith('.tgz'));
    assert.equal(files.length, 1, pkg.name);
    const tarball = path.join(dest, files[0]);
    const packed = JSON.parse(execFileSync('tar', ['-xOf', tarball, 'package/package.json'], { encoding: 'utf8' }));
    for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const range of Object.values(packed[section] || {})) {
        assert.ok(!range.startsWith('workspace:'), pkg.name + ' contains an unpublished range');
      }
    }
    tarballs.set(pkg.name, tarball);
  }

  function consumer(name, selected, source) {
    const dir = path.join(temp, name);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name, private: true, type: 'module' }));
    // npm receives paths through environment variables to preserve spaces on Windows.
    const deps = selected.map(n => tarballs.get(n));
    assert.ok(deps.every(Boolean), 'Missing tarball');
    const env = { ...process.env };
    deps.forEach((file, i) => { env['WAYSNX_TGZ_' + i] = file; });
    const args = deps.map((_, i) => process.platform === 'win32'
      ? '"%WAYSNX_TGZ_' + i + '%"' : '"$WAYSNX_TGZ_' + i + '"').join(' ');
    run('npm install --no-audit --no-fund ' + args, dir, env);
    fs.writeFileSync(path.join(dir, 'check.mjs'), source);
    run('node check.mjs', dir);
  }

  consumer('communication', ['@waysnx/ui-communication'], `
    import assert from 'node:assert/strict';
    import * as communication from '@waysnx/ui-communication';
    assert.ok(Object.keys(communication).length);
    const fs = await import('node:fs');
    assert.ok(!fs.existsSync('node_modules/@waysnx/ui-core'), 'Unexpected UI core dependency');
  `);
  consumer('aggregate', [...tarballs.keys()], `
    import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import { createElement } from 'react';
    import { renderToString } from 'react-dom/server';
    import { Button, Grid, DataGrid } from '@waysnx/ui-kit';
    import { Select } from '@waysnx/ui-core';
    import { Alert } from '@waysnx/ui-feedback';
    const require = createRequire(import.meta.url);
    const cjs = require('@waysnx/ui-kit');
    // ESM and CommonJS can instantiate separate copies of the modules.
    assert.ok(cjs.Grid);
    assert.ok(cjs.DataGrid);
    assert.notEqual(cjs.Grid, cjs.DataGrid);
    assert.notEqual(Grid, DataGrid);
    assert.ok(require.resolve('@waysnx/ui-kit/styles.css'));
    assert.ok(renderToString(createElement(Button, null, 'Save')).includes('Save'));
    const { TranslationProvider } = require('@waysnx/ui-i18n');
    for (const [placeholder, close] of [['Choisir', 'Fermer'], ['Wählen', 'Schließen']]) {
      const html = renderToString(createElement(TranslationProvider, {
        messages: { 'select.placeholder': placeholder, 'alert.close': close }
      }, createElement('div', null, createElement(Select, { options: [] }),
        createElement(Alert, { message: 'Notice' }))));
      assert.ok(html.includes(placeholder) && html.includes(close), 'Packed translation context mismatch');
    }
    for (const name of ${JSON.stringify([...tarballs.keys()])}) {
      assert.ok(await import(name), name);
    }
  `);
  console.log('Packed consumer checks passed for ' + tarballs.size + ' packages.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
