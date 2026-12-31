import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MarkdownEditor } from '../../ui-data/src/components/MarkdownEditor/MarkdownEditor';
import { JSONEditor } from '../../ui-data/src/components/JSONEditor/JSONEditor';
import { CodeEditor } from '../../ui-data/src/components/CodeEditor/CodeEditor';
import { XMLViewer } from '../../ui-data/src/components/XMLViewer/XMLViewer';
import { MarkdownViewer } from '../../ui-data/src/components/MarkdownViewer/MarkdownViewer';

afterEach(cleanup);
describe('data editor and viewer corrections', () => {
  it('updates editors when external values change', () => {
    const { rerender } = render(<MarkdownEditor value="old" />);
    rerender(<MarkdownEditor value="new" />);
    expect((screen.getByLabelText('Markdown editor') as HTMLTextAreaElement).value).toBe('new');
    rerender(<CodeEditor value="old" readOnly />);
    const code = screen.getByLabelText('typescript code editor') as HTMLTextAreaElement;
    fireEvent.keyDown(code, { key: 'Tab' });
    expect(code.value).toBe('old');
    rerender(<CodeEditor value="new" readOnly />);
    expect(code.value).toBe('new');
  });

  it('keeps invalid JSON drafts and accepts external resets', () => {
    const change = vi.fn();
    const { rerender } = render(<JSONEditor value='{}' onChange={change} />);
    const input = screen.getByLabelText('JSON editor') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '{' } });
    expect(input.value).toBe('{');
    expect(change).not.toHaveBeenCalled();
    rerender(<JSONEditor value='{"reset":true}' onChange={change} />);
    expect(input.value).toBe('{"reset":true}');
  });

  it('isolates toolbar edits between editors', () => {
    const change = vi.fn();
    render(<><MarkdownEditor value="first" /><MarkdownEditor value="second" onChange={change} /></>);
    const buttons = screen.getAllByTitle('Bold');
    fireEvent.click(buttons[1]);
    expect(change).toHaveBeenCalledWith('****second');
  });

  it('renders XML and Markdown as safe text', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const { container } = render(<><XMLViewer content={payload} />
      <MarkdownViewer content={'# Heading\n<script>alert(1)</script>\n[x](javascript:alert)'} /></>);
    expect(container.querySelector('img, script, a')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Heading' })).toBeTruthy();
    expect(container.textContent).toContain(payload);
  });
});
