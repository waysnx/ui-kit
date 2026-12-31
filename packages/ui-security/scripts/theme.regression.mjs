import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const security = fileURLToPath(new URL('../src/', import.meta.url));
const tokens = readFileSync(new URL('../../ui-core/src/styles/tokens.css', import.meta.url), 'utf8');

function components(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? components(path) : entry.name.endsWith('.tsx') ? [path] : [];
  });
}

test('security component colors use shared tokens without OS-only dark overrides', () => {
  const sources = components(join(security, 'components')).map((file) => readFileSync(file, 'utf8'));
  assert.ok(sources.some((source) => source.includes('var(--wx-color-text')));
  for (const source of sources) {
    assert.doesNotMatch(source, /@media\s*\(prefers-color-scheme:\s*dark\)/);
    for (const match of source.matchAll(/var\((--wx-color-[\w-]+)/g)) {
      assert.ok(tokens.includes(match[1] + ':'), 'Missing shared token ' + match[1]);
    }
  }
});

test('security theme and motion rules respect explicit themes and application scope', () => {
  const css = readFileSync(join(security, 'styles/index.css'), 'utf8');
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /:root:not\(\[data-theme="light"\]\), \[data-theme="system"\]/);
  assert.doesNotMatch(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\*/);
});
