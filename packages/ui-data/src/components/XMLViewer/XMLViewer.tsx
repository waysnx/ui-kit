import React, { useState } from 'react';
import type { XMLViewerProps } from '../../types';

// Render source as React text nodes so XML content can never become HTML.
function highlightXml(content: string): React.ReactNode[][] {
  const lines: React.ReactNode[][] = [[]];
  const tokens = /<!--[\s\S]*?(?:-->|$)|<\/?[\w:.-]+|"[^"]*"|'[^']*'|[\w:.-]+(?=\s*=)/g;
  let offset = 0;
  let index = 0;
  function append(text: string, kind?: string) {
    const parts = text.split('\n');
    parts.forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1].push(kind
        ? <span key={index++} className={'wx-adv-xml-' + kind}>{part}</span>
        : <React.Fragment key={index++}>{part}</React.Fragment>);
    });
  }
  for (const match of content.matchAll(tokens)) {
    const start = match.index!;
    append(content.slice(offset, start));
    const token = match[0];
    const kind = token.startsWith('<!--') ? 'comment' : token.startsWith('<') ? 'tag'
      : token.startsWith('"') || token.startsWith("'") ? 'string' : 'attribute';
    append(token, kind);
    offset = start + token.length;
  }
  append(content.slice(offset));
  return lines;
}

export function XMLViewer({ content, showLineNumbers = true, className = '' }: XMLViewerProps) {
  const lines = highlightXml(content);
  const [copyStatus, setCopyStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Copy unavailable');
    }
  }

  return (
    <div className={`wx-adv-code-viewer ${className}`}>
      <div className="wx-adv-code-viewer__header">
        <span>XML</span>
        <button onClick={copy} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--wx-color-text-muted)' }} type="button">Copy</button>
        <span role="status">{copyStatus}</span>
      </div>
      <div className="wx-adv-code-viewer__body">
        {showLineNumbers && (
          <div className="wx-adv-code-viewer__lines" aria-hidden="true">
            {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
          </div>
        )}
        <div className="wx-adv-code-viewer__code" style={{ overflowX: 'auto', whiteSpace: 'pre' }}>
          {lines.map((line, i) => <div key={i}>{line.length ? line : '\u00a0'}</div>)}
        </div>
      </div>
    </div>
  );
}
