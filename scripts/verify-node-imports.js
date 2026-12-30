// Run after building the workspace. Exercise the package exports without a CSS loader.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const packages = path.resolve(__dirname, '../packages');

for (const [folder, symbol] of [
  ['ui-core', 'Button'],
  ['ui-form-builder', 'DynamicForm'],
  ['ui-security', 'AccessDenied'],
  ['ui-docs', 'MarkdownRenderer'],
  ['ui-kit-meta', 'Button'],
]) {
  const cwd = path.join(packages, folder);
  const pkg = require(path.join(cwd, 'package.json'));
  const specifier = JSON.stringify(pkg.exports ? pkg.name : pkg.main);
  for (const format of ['module', 'commonjs']) {
    if (format === 'commonjs' && !pkg.exports?.['.']?.require) continue;
    const load = format === 'module'
      ? 'import { ' + symbol + ' as component } from ' + specifier
      : 'const component = require(' + specifier + ').' + symbol;
    execFileSync(process.execPath, ['--input-type=' + format, '-e',
      load + '; if (!component) throw Error("Missing ' + symbol + '")'],
    { cwd, stdio: 'inherit' });
    console.log(pkg.name, format, 'OK');
  }
}

const core = path.join(packages, 'ui-core');
execFileSync(process.execPath, ['--input-type=module', '-e', `
  import { createElement } from 'react';
  import { renderToString } from 'react-dom/server';
  import { Button, DatePicker, DateTimePicker, DateRangePicker, TimePicker } from '@waysnx/ui-core';
  for (const component of [Button, DatePicker, DateTimePicker, DateRangePicker, TimePicker]) {
    if (!renderToString(createElement(component, { label: 'Test' }))) throw Error('Empty SSR output');
  }
`], { cwd: core, stdio: 'inherit' });

const read = file => fs.readFileSync(path.join(core, 'dist', file), 'utf8');
assert.match(read('styles/index.css'), /^@import "\.\/react-datepicker\.css";/);
for (const file of ['index.css', 'styles/react-datepicker.css']) {
  assert.match(read(file), /\.react-datepicker__day--selected/);
  assert.match(read(file), /\.react-datepicker__time-container/);
}
console.log('Core server rendering and calendar CSS checks passed.');
