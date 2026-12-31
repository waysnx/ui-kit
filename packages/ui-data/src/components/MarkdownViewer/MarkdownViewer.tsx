import { MarkdownContent } from '../MarkdownContent';
import type { MarkdownViewerProps } from '../../types';

export function MarkdownViewer({ content, className = '' }: MarkdownViewerProps) {
  return (
    <div className={`wx-adv-markdown-viewer ${className}`}
      style={{ padding: 16, fontSize: 14, lineHeight: 1.7, color: 'var(--wx-color-text)' }}
      role="document" aria-label="Markdown content">
      <MarkdownContent content={content} />
    </div>
  );
}
