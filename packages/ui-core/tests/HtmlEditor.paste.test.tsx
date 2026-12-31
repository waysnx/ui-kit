import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HtmlEditor } from '../src/components/HtmlEditor/HtmlEditor';

const originalExec = Object.getOwnPropertyDescriptor(document, 'execCommand');
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (originalExec) Object.defineProperty(document, 'execCommand', originalExec);
  else Reflect.deleteProperty(document, 'execCommand');
});

it('normalizes browser formatting tags when loading and emitting values', () => {
  const change = vi.fn();
  const view = render(<HtmlEditor label="Editor" value="<div><b>Bold</b></div><div><i>Italic</i><s>Old</s></div>" onChange={change} />);
  const editor = view.getByRole('textbox', { name: 'Editor' });
  expect(editor.innerHTML).toBe('<p><strong>Bold</strong></p><p><em>Italic</em><del>Old</del></p>');
  editor.innerHTML = '<div><b>New</b></div><div>Line</div>';
  fireEvent.input(editor);
  expect(change).toHaveBeenLastCalledWith('<p><strong>New</strong></p><p>Line</p>');
});

it('escapes plain text paste and protects pasted links', () => {
  const exec = vi.fn().mockReturnValue(true);
  Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
  const view = render(<HtmlEditor label="Editor" value="" />);
  const editor = view.getByRole('textbox', { name: 'Editor' });
  const paste = (html: string, text: string) => fireEvent.paste(editor, {
    clipboardData: { getData: (type: string) => type === 'text/html' ? html : text },
  });
  paste('', '<img src=x> & text\nNext');
  expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<p>&lt;img src=x&gt; &amp; text</p><p>Next</p>');
  paste('<a href="javascript:alert(1)">bad</a><a href="https://example.com" target="_blank">good</a>', '');
  const html = exec.mock.lastCall![2] as string;
  const template = document.createElement('template');
  template.innerHTML = html;
  expect(template.content.querySelector('a')?.hasAttribute('href')).toBe(false);
  expect(template.content.querySelectorAll('a')[1].getAttribute('rel')).toBe('noopener noreferrer');
});
