import { useState, useMemo, useEffect, useRef } from 'react';
import { MarkdownContent } from '../MarkdownContent';
import type { MarkdownEditorProps } from '../../types';

export function MarkdownEditor({
  value,
  onChange,
  showPreview = true,
  showToolbar = true,
  placeholder = 'Write markdown...',
  minHeight = 200,
  className = '',
}: MarkdownEditorProps) {
  const [localValue, setLocalValue] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setLocalValue(value); }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const v = e.target.value;
    setLocalValue(v);
    onChange?.(v);
  };

  const stats = useMemo(() => {
    const words = localValue.trim() ? localValue.trim().split(/\s+/).length : 0;
    const lines = localValue.split('\n').length;
    return { words, lines };
  }, [localValue]);

  const insertMarkdown = (prefix: string, suffix = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = localValue.slice(start, end);
    const newValue = localValue.slice(0, start) + prefix + selected + suffix + localValue.slice(end);
    setLocalValue(newValue);
    onChange?.(newValue);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    });
  };

  return (
    <div className={`wx-adv-markdown-editor ${className}`}>
      {showToolbar && (
        <div className="wx-adv-toolbar">
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('**', '**')} title="Bold" type="button"><b>B</b></button>
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('*', '*')} title="Italic" type="button"><i>I</i></button>
          <span className="wx-adv-toolbar__separator" />
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('# ')} title="Heading" type="button">H</button>
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('- ')} title="List" type="button">☰</button>
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('1. ')} title="Ordered List" type="button">1.</button>
          <span className="wx-adv-toolbar__separator" />
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('[', '](url)')} title="Link" type="button">🔗</button>
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('`', '`')} title="Code" type="button">{'{}'}</button>
          <button className="wx-adv-toolbar__btn" onClick={() => insertMarkdown('> ')} title="Quote" type="button">❝</button>
        </div>
      )}
      <div className="wx-adv-markdown-editor__body" style={{ minHeight }}>
        <textarea
          ref={textareaRef}
          className="wx-adv-markdown-editor__input"
          value={localValue}
          onChange={handleChange}
          placeholder={placeholder}
          style={{ minHeight }}
          aria-label="Markdown editor"
        />
        {showPreview && (
          <div className="wx-adv-markdown-editor__preview">
            <MarkdownContent content={localValue} />
          </div>
        )}
      </div>
      <div className="wx-adv-markdown-editor__footer">
        <span>Words: {stats.words}</span>
        <span>Lines: {stats.lines}</span>
      </div>
    </div>
  );
}
