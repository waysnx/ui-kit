import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Barcode } from '../src/components/Barcode';
import type { BarcodeFormat } from '../src/types';

afterEach(cleanup);

// Independent module fixtures from ReportLab, without quiet zones.
const fixtures: [BarcodeFormat, string, string][] = [
  ['CODE128', 'AB', '110100100001010001100010001011000111101011101100011101011'],
  ['CODE128', '12345678', '1101001110010110011100100010110001110001011011000010100100011101101100011101011'],
  ['EAN13', '4006381333931', '10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101'],
  ['EAN8', '96385074', '1010001011010111101111010110111010101001110111001010001001011100101'],
  ['UPC', '036000291452', '10100011010111101010111100011010001101000110101010110110011101001100110101110010011101101100101'],
];

for (const [format, value, bits] of fixtures) {
  it('renders the reference bars for ' + format + ' ' + value, () => {
    const width = bits.length + 24;
    const { container } = render(<Barcode format={format} value={value} width={width} />);
    const row = Array(width).fill('0');
    container.querySelectorAll('g rect').forEach(bar => {
      const start = Number(bar.getAttribute('x'));
      row.fill('1', start, start + Number(bar.getAttribute('width')));
    });
    expect(row.join('')).toBe('0'.repeat(12) + bits + '0'.repeat(12));
  });
}

it('removes the previous barcode and download for invalid or unavailable formats', () => {
  const view = render(<Barcode value="ABC" />);
  expect(view.getByRole('img')).toBeTruthy();
  for (const props of [
    { format: 'EAN13', value: '4006381333932' },
    { format: 'CODE39', value: 'ABC' },
    { format: 'CODE128', value: '' },
    { format: 'CODE128', value: 'ABC', width: 10 },
  ] as const) {
    view.rerender(<Barcode {...props} />);
    expect(view.queryByRole('img')).toBeNull();
    expect(view.queryByRole('button')).toBeNull();
    expect(view.getByRole('status')).toBeTruthy();
  }
});
