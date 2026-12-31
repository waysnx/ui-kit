import React from 'react';

function safeLink(url: string) {
  return /^(https?:\/\/|mailto:|\/[^/]|#)/i.test(url) ? url : undefined;
}

function inline(text: string): React.ReactNode[] {
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^\s)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    parts.push(text.slice(end, match.index));
    const key = match.index;
    if (match[1]) parts.push(<strong key={key}>{match[1]}</strong>);
    else if (match[2]) parts.push(<em key={key}>{match[2]}</em>);
    else if (match[3]) parts.push(<code key={key}>{match[3]}</code>);
    else {
      const href = safeLink(match[5]);
      parts.push(href ? <a key={key} href={href}>{match[4]}</a> : match[4]);
    }
    end = match.index! + match[0].length;
  }
  parts.push(text.slice(end));
  return parts;
}

// A small Markdown subset shared by the editor preview and viewer.
// Source text is rendered as text, including any raw HTML.
export function MarkdownContent({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = /^(#{1,3}) (.*)$/.exec(line);
    const list = /^(?:- |\d+\. )(.*)$/.exec(line);
    if (heading) {
      blocks.push(React.createElement('h' + heading[1].length, { key: i }, inline(heading[2])));
    } else if (list) {
      const start = i;
      const ordered = /^\d+\. /.test(line);
      const items: React.ReactNode[] = [];
      while (i < lines.length) {
        const item = (ordered ? /^\d+\. (.*)$/ : /^- (.*)$/).exec(lines[i]);
        if (!item) break;
        items.push(<li key={i}>{inline(item[1])}</li>);
        i++;
      }
      i--;
      blocks.push(ordered ? <ol key={start}>{items}</ol> : <ul key={start}>{items}</ul>);
    } else if (line.startsWith('> ')) {
      blocks.push(<blockquote key={i}>{inline(line.slice(2))}</blockquote>);
    } else {
      blocks.push(<div key={i}>{line ? inline(line) : <br />}</div>);
    }
  }
  return <>{blocks}</>;
}
