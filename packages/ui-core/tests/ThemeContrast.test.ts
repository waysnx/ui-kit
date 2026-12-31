import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const light = css.slice(0, css.indexOf('/* Shared theme tokens'));
const dark = css.slice(css.indexOf('[data-theme="dark"]'), css.indexOf('@media (prefers-color-scheme: dark)'));
const system = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
function token(block: string, name: string): string {
  const match = block.match(new RegExp('--wx-color-' + name + ':\\s*(#[0-9a-f]{6})', 'i'));
  if (!match) throw new Error('Missing token: ' + name);
  return match[1];
}
function luminance(hex: string): number {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(a: string, b: string): number {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
it('keeps text and control indicators readable in both palettes', () => {
  for (const palette of [light, dark]) {
    for (const text of ['text', 'text-muted', 'link']) {
      expect(contrast(token(palette, text), token(palette, 'surface'))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(token(palette, 'primary'), token(palette, 'primary-contrast'))).toBeGreaterThanOrEqual(4.5);
    for (const indicator of ['focus', 'control-border']) {
      expect(contrast(token(palette, indicator), token(palette, 'surface'))).toBeGreaterThanOrEqual(3);
    }
  }
});
it('uses the same dark palette in system mode', () => {
  for (const name of ['surface', 'text', 'text-muted', 'primary', 'primary-contrast', 'focus', 'control-border', 'link']) {
    expect(token(system, name)).toBe(token(dark, name));
  }
});
