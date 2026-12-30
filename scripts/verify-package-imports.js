#!/usr/bin/env node
// Run after building all libraries: node scripts/verify-package-imports.js
const fs = require('node:fs');
const path = require('node:path');
const { isBuiltin } = require('node:module');
const root = path.resolve(__dirname, '../packages');
const ts = require(require.resolve('typescript', { paths: [path.join(root, 'ui-core')] }));

function importsOf(dir, manifest) {
  const imports = new Set();
  const files = manifest.main.startsWith('dist/')
    ? fs.readdirSync(path.join(dir, 'dist'), { recursive: true })
      .filter(file => /\.(?:[cm]?js|d\.[cm]?ts)$/.test(file))
      .map(file => path.join('dist', file))
    : [manifest.main, manifest.types];
  for (const file of files) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      if (fileName.startsWith('.') || isBuiltin(fileName)) continue;
      const parts = fileName.split('/');
      imports.add(parts.slice(0, fileName.startsWith('@') ? 2 : 1).join('/'));
    }
  }
  return imports;
}

// These dependencies are intentionally bundled by tsup for CommonJS compatibility.
const bundled = { '@waysnx/ui-docs': new Set(['react-markdown']) };
let checked = 0;
function fail(name, message) {
  console.error(name + ': ' + message);
  process.exitCode = 1;
}

for (const folder of fs.readdirSync(root)) {
  const dir = path.join(root, folder);
  const manifestPath = path.join(dir, 'package.json');
  if (!fs.existsSync(manifestPath)) continue;
  const pkg = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (pkg.private) continue;
  if (!fs.existsSync(path.join(dir, pkg.main))) {
    fail(pkg.name, 'missing build output. Build the package first.');
    continue;
  }
  const imports = importsOf(dir, pkg);
  const peers = pkg.peerDependencies || {};
  const declared = { ...pkg.dependencies, ...pkg.optionalDependencies, ...peers };
  for (const name of imports) {
    if (!declared[name]) fail(pkg.name, 'undeclared import ' + name);
  }
  for (const name of Object.keys(declared)) {
    // Renderer peers and aggregate pass-through peers are part of the consumer contract.
    if (peers[name] && (name === 'react-dom' || pkg.name === '@waysnx/ui-kit')) continue;
    if (!imports.has(name) && !bundled[pkg.name]?.has(name)) fail(pkg.name, 'unused dependency ' + name);
    if (name.startsWith('@waysnx/') && pkg.name !== '@waysnx/ui-kit' && !peers[name]) {
      fail(pkg.name, 'use a shared peer for ' + name);
    }
  }
  checked++;
}
console.log('Checked built imports for ' + checked + ' packages.');
