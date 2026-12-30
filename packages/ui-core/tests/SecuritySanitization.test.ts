import { expect, it, vi } from 'vitest';
import { EncryptionService } from '../../ui-security/src/services/EncryptionService';
import { sanitizeHTML } from '../../ui-security/src/utils/input';

const service = new EncryptionService();

it('keeps safe links and formatting but removes unsafe links, handlers and inline styles', () => {
  const result = service.sanitizeHtml('<p style="color:red" onclick="x()"><a href="/help">Help</a> <a href="javascript:void(0)">Bad</a><strong>OK</strong></p>');
  expect(result).toBe('<p><a href="/help">Help</a> <a>Bad</a><strong>OK</strong></p>');
  expect(sanitizeHTML('<p><b>OK</b><a href="/help">Help</a></p>')).toBe('<p><b>OK</b>Help</p>');
});

it('allows narrowing formatting without opting into active content', () => {
  expect(service.sanitizeHtml('<b>B</b><i>I</i><script>bad()</script>', ['i', 'script'])).toBe('B<i>I</i>');
  expect(service.sanitizeHtml('<p>Plain</p>', [])).toBe('Plain');
  expect(sanitizeHTML('<p style="color:red" data-user="a">Hi</p>')).toBe('<p>Hi</p>');
});

it('fails closed without a DOM and can still escape plain text', () => {
  vi.stubGlobal('window', undefined);
  vi.stubGlobal('document', undefined);
  try {
    expect(service.sanitizeHtml('<b>Hi</b>')).toBe('');
    expect(sanitizeHTML('<b>Hi</b>')).toBe('');
    expect(service.sanitizeInput('A & <B>')).toBe('A &amp; &lt;B&gt;');
  } finally {
    vi.unstubAllGlobals();
  }
});
