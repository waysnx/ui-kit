import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { MarkdownRenderer } from '../../ui-docs/src/components/MarkdownRenderer';

afterEach(cleanup);

it('renders inline code, fenced code and links with normal navigation', () => {
  const fence = String.fromCharCode(96).repeat(3);
  const content = 'Use ' + String.fromCharCode(96) + 'value' + String.fromCharCode(96)
    + ' and [guide](/guide).\n\n' + fence + 'js\nconst x = 1;\n' + fence;
  const view = render(<MarkdownRenderer content={content} />);
  expect(view.container.querySelector('p code')?.textContent).toBe('value');
  expect(view.container.querySelector('pre code')?.textContent).toContain('const x = 1;');
  expect(view.getByRole('link', { name: 'guide' }).getAttribute('target')).toBeNull();
  expect(view.container.querySelector('[node]')).toBeNull();
});
