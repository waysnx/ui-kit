// Run after building the workspace. Node must render without browser globals.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');

const packages = path.resolve(__dirname, '../packages');
const cases = [
  ['ui-core', 'Button', { children: 'Server button' }],
  ['ui-core', 'DatePicker', { label: 'Date' }],
  ['ui-core', 'TimePicker', { label: 'Time' }],
  ['ui-accessibility', 'AccessibilityProvider', { children: 'Accessible content' }],
  ['ui-docs', 'MarkdownRenderer', { content: '# Server heading' }],
];

for (const [folder, symbol, props] of cases) {
  const cwd = path.join(packages, folder);
  const name = createRequire(path.join(cwd, 'package.json'))('./package.json').name;
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import { createElement } from 'react';
    import { renderToString } from 'react-dom/server';
    import * as library from ${JSON.stringify(name)};
    assert.equal(typeof window, 'undefined');
    assert.equal(typeof document, 'undefined');
    assert.ok(library[${JSON.stringify(symbol)}]);
    assert.ok(renderToString(createElement(library[${JSON.stringify(symbol)}], ${JSON.stringify(props)})));
  `], { cwd, stdio: 'inherit' });
  console.log(name, symbol, 'SSR OK');
}
