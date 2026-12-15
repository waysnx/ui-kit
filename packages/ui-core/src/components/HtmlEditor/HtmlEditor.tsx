import React, { useState, useRef, useEffect, useId, useCallback, useMemo } from 'react';
import DOMPurify from 'dompurify';
import type { Config as DOMPurifyConfig } from 'dompurify';
import { useTranslation } from '../../i18n';
import './HtmlEditor.css';
import './BlockFormatDropdown.css';
import { warn } from '../../dev';
import {
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  StrikethroughIcon,
  CodeIcon,
  CodeBlockIcon,
  BlockquoteIcon,
  BulletListIcon,
  NumberedListIcon,
  LinkIcon,
  ImageIcon,
  UndoIcon,
  RedoIcon,
  ClearFormatIcon,
} from './icons';
import { BlockFormatDropdown } from './BlockFormatDropdown';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type HtmlEditorToolbarAction =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'codeBlock'
  | 'blockquote'
  | 'p'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'ul'
  | 'ol'
  | 'link'
  | 'image'
  | 'undo'
  | 'redo'
  | 'clearFormat';

export type ToolbarGroup = HtmlEditorToolbarAction | 'divider' | 'group';

export interface CustomToolbarAction {
  id: string;
  label: string;
  title: string;
  icon?: React.ReactNode;
  onClick: (editor: HtmlEditorRef) => void | Promise<void>;
  disabled?: (editorState: EditorState) => boolean;
  hidden?: (editorState: EditorState) => boolean;
}

export interface EditorState {
  isEmpty: boolean;
  isEditing: boolean;
  selection?: Selection;
  range?: Range;
  currentFormat?: {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
  };
}

export interface HtmlEditorRef {
  focus: () => void;
  getValue: () => string;
  setValue: (html: string) => void;
  insertHtml: (html: string) => void;
  getSelection: () => Selection | null;
  getSelectedText: () => string;
  applyFormat: (command: string, value?: string) => void;
  clear: () => void;
}

export interface MediaPickerResult {
  src: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface LinkResult {
  url: string;
  text: string;
  openInNewTab?: boolean;
}

export interface CodeBlockConfig {
  languages?: string[];
  defaultLanguage?: string;
}

export interface HtmlEditorProps {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  minHeight?: number;
  toolbar?: ToolbarGroup[];
  customActions?: CustomToolbarAction[];
  codeBlockConfig?: CodeBlockConfig;
  supportedLinkSchemes?: ('http' | 'https' | 'mailto' | 'tel' | 'relative' | 'anchor')[];
  onImageInsert?: (callback: (result: MediaPickerResult) => void) => void;
  onLinkInsert?: (currentSelection: { text: string; url?: string }, callback: (result: LinkResult) => void) => void;
  sanitizationConfig?: DOMPurifyConfig;
  id?: string;
  className?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  testId?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sanitization Configuration
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'em',
  'u',
  'del',
  'code',
  'pre',
  'a',
  'ul',
  'ol',
  'li',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'img',
  'figure',
  'figcaption',
];

const DEFAULT_ALLOWED_ATTR = [
  'href',
  'title',
  'alt',
  'src',
  'width',
  'height',
  'data-language',
  'data-*',
];

function getDefaultSanitizationConfig(): DOMPurifyConfig {
  return {
    ALLOWED_TAGS: DEFAULT_ALLOWED_TAGS as string[],
    ALLOWED_ATTR: DEFAULT_ALLOWED_ATTR as string[],
    ALLOW_DATA_ATTR: true,
    KEEP_CONTENT: true,
    FORCE_BODY: false,
    SANITIZE_DOM: true,
    RETURN_DOM: false,
    RETURN_DOM_FRAGMENT: false,
  };
}

function sanitizeHtml(html: string, customConfig?: DOMPurifyConfig): string {
  const config = { ...getDefaultSanitizationConfig(), ...customConfig };
  const result = DOMPurify.sanitize(html, config);
  return typeof result === 'string' ? result : '';
}

function validateUrl(url: string, supportedSchemes: string[]): boolean {
  if (!url) return false;

  const trimmed = url.trim();

  // Check for javascript: and other dangerous schemes
  if (/^(javascript|vbscript|data|blob):/i.test(trimmed)) {
    return false;
  }

  // mailto: and tel:
  if (/^(mailto|tel):/i.test(trimmed)) {
    return supportedSchemes.includes('mailto') || supportedSchemes.includes('tel');
  }

  // http/https
  if (/^https?:\/\//i.test(trimmed)) {
    return supportedSchemes.includes('http') || supportedSchemes.includes('https');
  }

  // Relative URLs (start with / or ../ or ./)
  if (/^(\/|\.\.?\/)/i.test(trimmed)) {
    return supportedSchemes.includes('relative');
  }

  // Anchor links (start with #)
  if (/^#/.test(trimmed)) {
    return supportedSchemes.includes('anchor');
  }

  // Root-relative (/)
  if (/^\/[^\/]/i.test(trimmed)) {
    return supportedSchemes.includes('relative');
  }

  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

export function HtmlEditor({
  label,
  value = '',
  onChange,
  placeholder = 'Start typing...',
  hint,
  error,
  disabled = false,
  readOnly = false,
  minHeight = 150,
  toolbar: toolbarProp = [
    'bold', 'italic', 'underline', 'strikethrough',
    'divider',
    'h1', 'h2', 'h3', 'p',
    'divider',
    'ul', 'ol', 'blockquote',
    'divider',
    'code', 'codeBlock',
    'divider',
    'link', 'image',
    'divider',
    'undo', 'redo', 'clearFormat'
  ],
  customActions = [],
  codeBlockConfig = { languages: ['javascript', 'python', 'html', 'css', 'json', 'bash'] },
  supportedLinkSchemes = ['http', 'https', 'mailto', 'anchor'],
  onImageInsert,
  onLinkInsert,
  sanitizationConfig,
  id,
  className,
  ariaLabel,
  ariaDescribedBy,
  testId,
}: HtmlEditorProps) {
  warn(Boolean(label || ariaLabel), 'HtmlEditor needs label');
  const { t } = useTranslation();
  const generatedId = useId();
  const finalId = id || generatedId;

  // State
  const [isFocused, setIsFocused] = useState(false);
  const [currentBlockFormat, setCurrentBlockFormat] = useState<'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'>('p');
  const [editorState, setEditorState] = useState<EditorState>({
    isEmpty: !value,
    isEditing: false,
  });

  // Refs
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<{ selection: Selection; range: Range }>({ selection: null as any, range: null as any });

  // Build aria-describedby
  const descriptionIds = [];
  if (error) descriptionIds.push(`${finalId}-error`);
  if (hint && !error) descriptionIds.push(`${finalId}-hint`);
  if (ariaDescribedBy) descriptionIds.push(ariaDescribedBy);
  const finalAriaDescribedBy = descriptionIds.length > 0 ? descriptionIds.join(' ') : undefined;

  // ─────────────────────────────────────────────────────────────────────────
  // Block Format Detection
  // ─────────────────────────────────────────────────────────────────────────

  const detectCurrentBlockFormat = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    let node: Node | null = range.startContainer;

    // Traverse up to find the block-level element
    while (node && node !== editorRef.current) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as HTMLElement;
        const tagName = element.tagName.toLowerCase();

        // Check if it's a heading or paragraph
        if (/^h[1-6]$/.test(tagName)) {
          setCurrentBlockFormat(tagName as any);
          return;
        }
        if (tagName === 'p') {
          setCurrentBlockFormat('p');
          return;
        }

        // If we're in a list or blockquote, check for nested paragraphs
        if (['li', 'blockquote'].includes(tagName)) {
          node = node.parentNode;
          continue;
        }
      }

      node = node.parentNode;
    }

    // Default to paragraph
    setCurrentBlockFormat('p');
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Selection/Caret Management
  // ─────────────────────────────────────────────────────────────────────────

  const saveSelection = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      selectionRef.current = { selection: sel, range };
      return { selection: sel, range };
    }
    return null;
  }, []);

  const restoreSelection = useCallback(() => {
    const { selection, range } = selectionRef.current;
    if (selection && range) {
      try {
        selection.removeAllRanges();
        selection.addRange(range);
      } catch (e) {
        // Selection might be invalid
      }
    }
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Value Synchronization
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      const sanitized = sanitizeHtml(value, sanitizationConfig);
      editorRef.current.innerHTML = sanitized;
    }
  }, [value, sanitizationConfig]);

  // ─────────────────────────────────────────────────────────────────────────
  // Input Handling
  // ─────────────────────────────────────────────────────────────────────────

  const handleInput = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      const content = e.currentTarget.innerHTML;
      const sanitized = sanitizeHtml(content, sanitizationConfig);
      onChange?.(sanitized);

      // Update editor state
      const isEmpty = !sanitized || sanitized === '<br>' || sanitized === '<p><br></p>';
      setEditorState((prev) => ({ ...prev, isEmpty }));

      // Detect and update current block format
      detectCurrentBlockFormat();
    },
    [onChange, sanitizationConfig, detectCurrentBlockFormat]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Formatting Actions
  // ─────────────────────────────────────────────────────────────────────────

  const applyFormat = useCallback((command: string, valueArg?: string) => {
    if (disabled || readOnly) return;
    document.execCommand(command, false, valueArg);
    editorRef.current?.focus();
  }, [disabled, readOnly]);

  const handleHeading = useCallback(
    (level: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p') => {
      if (disabled || readOnly) return;
      setCurrentBlockFormat(level);
      const command = 'formatBlock';
      const value = level === 'p' ? '<p>' : `<${level}>`;
      applyFormat(command, value);
      editorRef.current?.focus();
      // Detect format again after applying
      setTimeout(() => detectCurrentBlockFormat(), 0);
    },
    [applyFormat, disabled, readOnly, detectCurrentBlockFormat]
  );

  const handleCodeBlock = useCallback(() => {
    if (disabled || readOnly) return;
    saveSelection();
    
    const availableLanguages = codeBlockConfig?.languages || ['javascript', 'python', 'html', 'css', 'json', 'bash'];
    const defaultLanguage = codeBlockConfig?.defaultLanguage || availableLanguages[0] || 'javascript';
    
    // Show language selection dialog
    const container = document.createElement('div');
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      z-index: 10000;
      max-width: 600px;
      width: 90%;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    
    const title = document.createElement('h3');
    title.textContent = 'Code Block Language';
    title.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: var(--wx-color-text, #333);';
    container.appendChild(title);
    
    const selectContainer = document.createElement('div');
    selectContainer.style.cssText = 'margin-bottom: 16px;';
    
    const select = document.createElement('select');
    select.style.cssText = `
      width: 100%;
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    
    availableLanguages.forEach((lang) => {
      const option = document.createElement('option');
      option.value = lang;
      option.textContent = lang;
      option.selected = lang === defaultLanguage;
      select.appendChild(option);
    });
    selectContainer.appendChild(select);
    container.appendChild(selectContainer);
    
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = 'display: flex; gap: 8px; justify-content: flex-end;';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      padding: 8px 16px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      background-color: var(--wx-color-surface, #fff);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: var(--wx-color-text, #333);
      transition: all 0.2s ease;
    `;
    cancelBtn.onmouseover = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface-hover, #f3f4f6)'; };
    cancelBtn.onmouseout = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface, #fff)'; };
    
    const insertBtn = document.createElement('button');
    insertBtn.textContent = 'Insert';
    insertBtn.style.cssText = `
      padding: 8px 16px;
      border: none;
      background-color: var(--wx-color-primary, #f19924);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: white;
      font-weight: 500;
      transition: all 0.2s ease;
    `;
    insertBtn.onmouseover = () => { insertBtn.style.opacity = '0.9'; };
    insertBtn.onmouseout = () => { insertBtn.style.opacity = '1'; };
    
    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(0, 0, 0, 0.5);
      z-index: 9999;
    `;
    
    const closeDialog = () => {
      document.body.removeChild(backdrop);
      document.body.removeChild(container);
      restoreSelection();
    };
    
    cancelBtn.onclick = closeDialog;
    backdrop.onclick = closeDialog;
    
    insertBtn.onclick = () => {
      const language = select.value;
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const selectedText = range.toString();
        range.deleteContents();

        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.setAttribute('data-language', language);
        code.textContent = selectedText || 'code here';
        pre.appendChild(code);

        range.insertNode(pre);
        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
      }
      closeDialog();
    };
    
    buttonGroup.appendChild(cancelBtn);
    buttonGroup.appendChild(insertBtn);
    container.appendChild(buttonGroup);
    
    document.body.appendChild(backdrop);
    document.body.appendChild(container);
    select.focus();
  }, [disabled, readOnly, saveSelection, restoreSelection, codeBlockConfig, handleInput]);

  const handleImage = useCallback(() => {
    if (disabled || readOnly) return;
    
    // Built-in image insertion dialog (always shown)
    const container = document.createElement('div');
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      z-index: 10000;
      max-width: 600px;
      width: 90%;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    
    const title = document.createElement('h3');
    title.textContent = 'Insert Image';
    title.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: var(--wx-color-text, #333);';
    container.appendChild(title);
    
    const form = document.createElement('form');
    form.style.cssText = 'display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;';
    
    // Image URL
    const srcLabel = document.createElement('label');
    srcLabel.textContent = 'Image URL';
    srcLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(srcLabel);
    
    const srcInput = document.createElement('input');
    srcInput.type = 'text';
    srcInput.value = '';
    srcInput.placeholder = 'https://example.com/image.jpg';
    srcInput.style.cssText = `
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    form.appendChild(srcInput);
    
    // Image preview
    const previewContainer = document.createElement('div');
    previewContainer.style.cssText = `
      margin-bottom: 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      overflow: hidden;
      background-color: var(--wx-color-muted, #f9fafb);
      max-height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 50px;
    `;
    
    const preview = document.createElement('img');
    preview.style.cssText = `
      max-width: 100%;
      max-height: 200px;
      object-fit: contain;
      display: none;
    `;
    previewContainer.appendChild(preview);
    form.appendChild(previewContainer);
    
    // Update preview on URL change
    srcInput.oninput = () => {
      if (srcInput.value) {
        preview.src = srcInput.value;
        preview.style.display = 'block';
        preview.onerror = () => {
          preview.style.display = 'none';
        };
      } else {
        preview.style.display = 'none';
      }
    };
    
    // Alt text
    const altLabel = document.createElement('label');
    altLabel.textContent = 'Alt Text (Accessibility)';
    altLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(altLabel);
    
    const altInput = document.createElement('input');
    altInput.type = 'text';
    altInput.value = '';
    altInput.placeholder = 'Describe the image for accessibility';
    altInput.style.cssText = `
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    form.appendChild(altInput);
    
    // Caption
    const captionLabel = document.createElement('label');
    captionLabel.textContent = 'Caption (Optional)';
    captionLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(captionLabel);
    
    const captionInput = document.createElement('input');
    captionInput.type = 'text';
    captionInput.value = '';
    captionInput.placeholder = 'Add a caption for the image';
    captionInput.style.cssText = `
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    form.appendChild(captionInput);
    
    container.appendChild(form);
    
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = 'display: flex; gap: 8px; justify-content: flex-end;';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      padding: 8px 16px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      background-color: var(--wx-color-surface, #fff);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: var(--wx-color-text, #333);
      transition: all 0.2s ease;
    `;
    cancelBtn.onmouseover = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface-hover, #f3f4f6)'; };
    cancelBtn.onmouseout = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface, #fff)'; };
    
    const insertBtn = document.createElement('button');
    insertBtn.type = 'button';
    insertBtn.textContent = 'Insert';
    insertBtn.style.cssText = `
      padding: 8px 16px;
      border: none;
      background-color: var(--wx-color-primary, #f19924);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: white;
      font-weight: 500;
      transition: all 0.2s ease;
    `;
    insertBtn.onmouseover = () => { insertBtn.style.opacity = '0.9'; };
    insertBtn.onmouseout = () => { insertBtn.style.opacity = '1'; };
    
    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(0, 0, 0, 0.5);
      z-index: 9999;
    `;
    
    const closeDialog = () => {
      if (document.body.contains(backdrop)) document.body.removeChild(backdrop);
      if (document.body.contains(container)) document.body.removeChild(container);
    };
    
    cancelBtn.onclick = closeDialog;
    backdrop.onclick = closeDialog;
    
    insertBtn.onclick = () => {
      const src = srcInput.value.trim();
      if (!src) {
        warn(true, 'HtmlEditor: Image URL is required');
        return;
      }
      
      saveSelection();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        
        if (captionInput.value) {
          const figure = document.createElement('figure');
          const img = document.createElement('img');
          img.src = src;
          img.alt = altInput.value || '';
          
          figure.appendChild(img);
          const figcaption = document.createElement('figcaption');
          figcaption.textContent = captionInput.value;
          figure.appendChild(figcaption);
          
          range.insertNode(figure);
        } else {
          const img = document.createElement('img');
          img.src = src;
          img.alt = altInput.value || '';
          range.insertNode(img);
        }
        
        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
      }
      closeDialog();
    };
    
    buttonGroup.appendChild(cancelBtn);
    buttonGroup.appendChild(insertBtn);
    container.appendChild(buttonGroup);
    
    document.body.appendChild(backdrop);
    document.body.appendChild(container);
    srcInput.focus();

    // Call optional onImageInsert callback if provided (for custom workflows)
    if (onImageInsert) {
      onImageInsert((result: MediaPickerResult) => {
        // Populate dialog fields with callback result
        if (result.src) srcInput.value = result.src;
        if (result.alt) altInput.value = result.alt;
        if (result.caption) captionInput.value = result.caption;
        // Trigger preview update
        srcInput.oninput?.({} as any);
      });
    }
  }, [disabled, readOnly, onImageInsert, saveSelection, handleInput]);

  const handleLink = useCallback(() => {
    if (disabled || readOnly) return;
    saveSelection();

    const sel = window.getSelection();
    const selectedText = sel ? sel.toString() : '';

    // Built-in link dialog (always shown)
    const container = document.createElement('div');
    container.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      z-index: 10000;
      max-width: 600px;
      width: 90%;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    
    const title = document.createElement('h3');
    title.textContent = 'Insert Link';
    title.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: var(--wx-color-text, #333);';
    container.appendChild(title);
    
    const form = document.createElement('form');
    form.style.cssText = 'display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;';
    
    // URL
    const urlLabel = document.createElement('label');
    urlLabel.textContent = 'URL';
    urlLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(urlLabel);
    
    const urlInput = document.createElement('input');
    urlInput.type = 'text';
    urlInput.value = '';
    urlInput.placeholder = 'https://example.com';
    urlInput.style.cssText = `
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    form.appendChild(urlInput);
    
    // Link text
    const textLabel = document.createElement('label');
    textLabel.textContent = 'Link Text';
    textLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(textLabel);
    
    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.value = selectedText || '';
    textInput.placeholder = 'Link text';
    textInput.style.cssText = `
      padding: 8px 12px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      border-radius: 4px;
      font-size: 14px;
      background-color: var(--wx-color-surface, #fff);
      color: var(--wx-color-text, #333);
    `;
    form.appendChild(textInput);
    
    // Open in new tab checkbox
    const checkboxContainer = document.createElement('label');
    checkboxContainer.style.cssText = 'display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px;';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = false;
    checkbox.style.cssText = 'cursor: pointer;';
    checkboxContainer.appendChild(checkbox);
    
    const checkboxLabel = document.createElement('span');
    checkboxLabel.textContent = 'Open in new tab';
    checkboxLabel.style.cssText = 'color: var(--wx-color-text, #333);';
    checkboxContainer.appendChild(checkboxLabel);
    
    form.appendChild(checkboxContainer);
    container.appendChild(form);
    
    const buttonGroup = document.createElement('div');
    buttonGroup.style.cssText = 'display: flex; gap: 8px; justify-content: flex-end;';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      padding: 8px 16px;
      border: 1px solid var(--wx-color-border, #e5e7eb);
      background-color: var(--wx-color-surface, #fff);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: var(--wx-color-text, #333);
      transition: all 0.2s ease;
    `;
    cancelBtn.onmouseover = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface-hover, #f3f4f6)'; };
    cancelBtn.onmouseout = () => { cancelBtn.style.backgroundColor = 'var(--wx-color-surface, #fff)'; };
    
    const insertBtn = document.createElement('button');
    insertBtn.type = 'button';
    insertBtn.textContent = 'Insert';
    insertBtn.style.cssText = `
      padding: 8px 16px;
      border: none;
      background-color: var(--wx-color-primary, #f19924);
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: white;
      font-weight: 500;
      transition: all 0.2s ease;
    `;
    insertBtn.onmouseover = () => { insertBtn.style.opacity = '0.9'; };
    insertBtn.onmouseout = () => { insertBtn.style.opacity = '1'; };
    
    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: rgba(0, 0, 0, 0.5);
      z-index: 9999;
    `;
    
    const closeDialog = () => {
      if (document.body.contains(backdrop)) document.body.removeChild(backdrop);
      if (document.body.contains(container)) document.body.removeChild(container);
    };
    
    cancelBtn.onclick = closeDialog;
    backdrop.onclick = closeDialog;
    
    insertBtn.onclick = () => {
      const url = urlInput.value.trim();
      if (!url) {
        warn(true, 'HtmlEditor: URL is required');
        return;
      }
      if (!validateUrl(url, supportedLinkSchemes)) {
        warn(true, `HtmlEditor: URL scheme not supported: ${url}`);
        return;
      }
      
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const link = document.createElement('a');
        link.href = url;
        link.textContent = textInput.value || 'link';
        if (checkbox.checked) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }

        range.deleteContents();
        range.insertNode(link);
        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
      }
      closeDialog();
    };
    
    buttonGroup.appendChild(cancelBtn);
    buttonGroup.appendChild(insertBtn);
    container.appendChild(buttonGroup);
    
    document.body.appendChild(backdrop);
    document.body.appendChild(container);
    urlInput.focus();

    // Call optional onLinkInsert callback if provided (for custom workflows)
    if (onLinkInsert) {
      onLinkInsert({ text: selectedText }, (result: LinkResult) => {
        // Populate dialog fields with callback result
        if (result.url) urlInput.value = result.url;
        if (result.text) textInput.value = result.text;
        if (result.openInNewTab) checkbox.checked = true;
      });
    }
  }, [disabled, readOnly, saveSelection, restoreSelection, supportedLinkSchemes, handleInput, onLinkInsert]);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      e.preventDefault();

      let html = e.clipboardData.getData('text/html');
      let text = e.clipboardData.getData('text/plain');

      if (!html && text) {
        html = text
          .split('\n')
          .map((line) => `<p>${line}</p>`)
          .join('');
      }

      if (html) {
        const sanitized = sanitizeHtml(html, sanitizationConfig);
        document.execCommand('insertHTML', false, sanitized);
      } else if (text) {
        document.execCommand('insertText', false, text);
      }
    },
    [disabled, readOnly, sanitizationConfig]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Toolbar Configuration with Icons
  // ─────────────────────────────────────────────────────────────────────────

  const toolbarConfig = useMemo(
    () => ({
      bold: {
        title: t('htmlEditor.boldTitle') || 'Bold',
        icon: <BoldIcon size={18} />,
        onClick: () => applyFormat('bold'),
      },
      italic: {
        title: t('htmlEditor.italicTitle') || 'Italic',
        icon: <ItalicIcon size={18} />,
        onClick: () => applyFormat('italic'),
      },
      underline: {
        title: t('htmlEditor.underlineTitle') || 'Underline',
        icon: <UnderlineIcon size={18} />,
        onClick: () => applyFormat('underline'),
      },
      strikethrough: {
        title: t('htmlEditor.strikethroughTitle') || 'Strikethrough',
        icon: <StrikethroughIcon size={18} />,
        onClick: () => applyFormat('strikethrough'),
      },
      code: {
        title: t('htmlEditor.codeTitle') || 'Inline Code',
        icon: <CodeIcon size={18} />,
        onClick: () => applyFormat('formatBlock', '<code>'),
      },
      codeBlock: {
        title: t('htmlEditor.codeBlockTitle') || 'Code Block',
        icon: <CodeBlockIcon size={18} />,
        onClick: handleCodeBlock,
      },
      blockquote: {
        title: t('htmlEditor.blockquoteTitle') || 'Blockquote',
        icon: <BlockquoteIcon size={18} />,
        onClick: () => applyFormat('formatBlock', '<blockquote>'),
      },
      ul: {
        title: t('htmlEditor.ulTitle') || 'Bullet List',
        icon: <BulletListIcon size={18} />,
        onClick: () => applyFormat('insertUnorderedList'),
      },
      ol: {
        title: t('htmlEditor.olTitle') || 'Numbered List',
        icon: <NumberedListIcon size={18} />,
        onClick: () => applyFormat('insertOrderedList'),
      },
      link: {
        title: t('htmlEditor.linkTitle') || 'Insert Link',
        icon: <LinkIcon size={18} />,
        onClick: handleLink,
      },
      image: {
        title: t('htmlEditor.imageTitle') || 'Insert Image',
        icon: <ImageIcon size={18} />,
        onClick: handleImage,
      },
      undo: {
        title: t('htmlEditor.undoTitle') || 'Undo',
        icon: <UndoIcon size={18} />,
        onClick: () => applyFormat('undo'),
      },
      redo: {
        title: t('htmlEditor.redoTitle') || 'Redo',
        icon: <RedoIcon size={18} />,
        onClick: () => applyFormat('redo'),
      },
      clearFormat: {
        title: t('htmlEditor.clearFormatTitle') || 'Clear Formatting',
        icon: <ClearFormatIcon size={18} />,
        onClick: () => applyFormat('removeFormat'),
      },
      p: {
        title: 'Paragraph',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>P</span>,
        onClick: () => handleHeading('p'),
      },
      h1: {
        title: 'Heading 1',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H1</span>,
        onClick: () => handleHeading('h1'),
      },
      h2: {
        title: 'Heading 2',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H2</span>,
        onClick: () => handleHeading('h2'),
      },
      h3: {
        title: 'Heading 3',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H3</span>,
        onClick: () => handleHeading('h3'),
      },
      h4: {
        title: 'Heading 4',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H4</span>,
        onClick: () => handleHeading('h4'),
      },
      h5: {
        title: 'Heading 5',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H5</span>,
        onClick: () => handleHeading('h5'),
      },
      h6: {
        title: 'Heading 6',
        icon: <span style={{ fontSize: '12px', fontWeight: 'bold' }}>H6</span>,
        onClick: () => handleHeading('h6'),
      },
    }),
    [t, applyFormat, handleCodeBlock, handleLink, handleImage, handleHeading]
  );

  const renderToolbar = () => {
    if (!toolbarProp || toolbarProp.length === 0) return null;

    const hasCustomActions = customActions && customActions.length > 0;
    const headingFormats = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    let blockFormatDropdownRendered = false;

    return (
      <div className="wx-htmleditor-toolbar">
        {toolbarProp.map((item, idx) => {
          if (item === 'divider') {
            return <div key={`divider-${idx}`} className="wx-htmleditor-toolbar-divider" />;
          }

          if (item === 'group') {
            return null;
          }

          // Render BlockFormatDropdown once for all heading and paragraph formats
          if ((headingFormats.includes(item as string) || item === 'p') && !blockFormatDropdownRendered) {
            blockFormatDropdownRendered = true;
            return (
              <BlockFormatDropdown
                key="block-format-dropdown"
                disabled={disabled || readOnly}
                value={currentBlockFormat}
                onChange={handleHeading}
                title="Block format"
                ariaLabel="Block format"
              />
            );
          }

          // Skip individual heading and paragraph buttons since dropdown handles them
          if (headingFormats.includes(item as string) || item === 'p') {
            return null;
          }

          const config = toolbarConfig[item as Exclude<HtmlEditorToolbarAction, 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'>];
          if (!config || !config.icon) return null;

          return (
            <button
              key={item}
              type="button"
              className="wx-htmleditor-toolbar-btn"
              onClick={config.onClick}
              title={config.title}
              disabled={disabled || readOnly}
              aria-label={config.title}
            >
              {config.icon}
            </button>
          );
        })}

        {hasCustomActions && toolbarProp.length > 0 && (
          <div className="wx-htmleditor-toolbar-divider" />
        )}

        {customActions.map((action) => (
          <button
            key={action.id}
            type="button"
            className="wx-htmleditor-toolbar-btn"
            onClick={() => action.onClick({
              focus: () => editorRef.current?.focus(),
              getValue: () => editorRef.current?.innerHTML || '',
              setValue: (html: string) => {
                if (editorRef.current) {
                  editorRef.current.innerHTML = sanitizeHtml(html, sanitizationConfig);
                  onChange?.(sanitizeHtml(html, sanitizationConfig));
                }
              },
              insertHtml: (html: string) => {
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0) {
                  const range = sel.getRangeAt(0);
                  const tempDiv = document.createElement('div');
                  tempDiv.innerHTML = sanitizeHtml(html, sanitizationConfig);
                  while (tempDiv.firstChild) {
                    range.insertNode(tempDiv.firstChild);
                  }
                  handleInput({ currentTarget: editorRef.current } as any);
                }
              },
              getSelection: () => window.getSelection(),
              getSelectedText: () => window.getSelection()?.toString() || '',
              applyFormat: (command: string, val?: string) => applyFormat(command, val),
              clear: () => {
                if (editorRef.current) {
                  editorRef.current.innerHTML = '';
                  onChange?.('');
                }
              }
            })}
            title={action.title}
            disabled={disabled || readOnly || action.disabled?.(editorState)}
            hidden={action.hidden?.(editorState) || false}
            aria-label={action.title}
          >
            {action.icon || action.label}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className={`wx-htmleditor-wrapper ${className || ''}`} data-testid={testId}>
      {label && <label htmlFor={finalId} className="wx-htmleditor-label">{label}</label>}

      <div
        className={`wx-htmleditor-container ${isFocused ? 'wx-htmleditor-container-focused' : ''} ${
          error ? 'wx-htmleditor-container-error' : ''
        } ${disabled || readOnly ? 'wx-htmleditor-container-disabled' : ''}`}
      >
        {renderToolbar()}

        <div
          ref={editorRef}
          id={finalId}
          contentEditable={!disabled && !readOnly}
          onInput={handleInput}
          onFocus={() => {
            setIsFocused(true);
            detectCurrentBlockFormat();
          }}
          onBlur={() => setIsFocused(false)}
          onClick={() => {
            // Detect block format when cursor moves via click
            setTimeout(() => detectCurrentBlockFormat(), 0);
          }}
          onKeyUp={() => {
            // Detect block format when cursor moves via keyboard
            setTimeout(() => detectCurrentBlockFormat(), 0);
          }}
          onPaste={handlePaste}
          className="wx-htmleditor-content"
          style={{ minHeight: `${minHeight}px` }}
          data-placeholder={placeholder}
          dir="ltr"
          suppressContentEditableWarning
          role="textbox"
          aria-label={ariaLabel || label}
          aria-invalid={!!error}
          aria-describedby={finalAriaDescribedBy}
          aria-multiline="true"
          aria-disabled={disabled || readOnly}
        />
      </div>

      {hint && !error && <div className="wx-htmleditor-hint" id={`${finalId}-hint`}>{hint}</div>}
      {error && <div className="wx-htmleditor-error-text" id={`${finalId}-error`} role="alert">{error}</div>}
    </div>
  );
}
