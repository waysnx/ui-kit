import type { BarcodeFormat } from '../../types';

// ISO/IEC 15417 module widths, indexed by Code 128 symbol (0–106).
const widths = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

function code128(value: string) {
  if (!/^[ -~]+$/.test(value)) return '';
  // Use subset C for digit pairs and B for printable ASCII.
  const paired = /^(?:[0-9]{2})+$/.test(value);
  const start = paired ? 105 : 104;
  const data = paired ? value.match(/../g)!.map(Number) : Array.from(value, c => c.charCodeAt(0) - 32);
  const check = data.reduce((sum, code, i) => sum + code * (i + 1), start) % 103;
  return [start, ...data, check, 106].map(code =>
    Array.from(widths[code], (width, i) => (i % 2 ? '0' : '1').repeat(Number(width))).join('')
  ).join('');
}

const left = ['0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011'];
const parity = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const right = left.map(bits => bits.replace(/[01]/g, bit => bit === '0' ? '1' : '0'));

function retail(value: string, length: number) {
  if (value.length !== length || !/^[0-9]+$/.test(value)) return '';
  const digits = Array.from(value, Number);
  const sum = digits.slice().reverse().reduce((n, digit, i) => n + digit * (i % 2 ? 3 : 1), 0);
  if (sum % 10) return '';
  const pattern = length === 8 ? 'LLLL' : parity[length === 13 ? digits.shift()! : 0];
  const a = digits.slice(0, pattern.length).map((d, i) =>
    pattern[i] === 'L' ? left[d] : right[d].split('').reverse().join(''));
  const b = digits.slice(pattern.length).map(d => right[d]);
  return '101' + a.join('') + '01010' + b.join('') + '101';
}

/** One bit per module, including clear space on both sides. */
export function encodeBarcode(value: string, format: BarcodeFormat): string | undefined {
  let bits: string;
  switch (format) {
    case 'CODE128': bits = code128(value); break;
    case 'EAN13': bits = retail(value, 13); break;
    case 'EAN8': bits = retail(value, 8); break;
    case 'UPC': bits = retail(value, 12); break;
    default: return undefined;
  }
  return bits && '0'.repeat(12) + bits + '0'.repeat(12);
}
