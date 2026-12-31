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
  HtmlSourceIcon,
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
  | 'clearFormat'
  | 'htmlView';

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
  height?: number;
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
  'target',
  'rel',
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
  if (typeof document === 'undefined' || !DOMPurify.isSupported) return '';
  // Browsers use different tags for the same editing commands. Normalize
  // inside an inert template before applying the configured sanitizer.
  const template = document.createElement('template');
  template.innerHTML = html;
  const replacements: Record<string, string> = {
    b: 'strong', i: 'em', s: 'del', strike: 'del', div: 'p',
  };
  for (const node of Array.from(template.content.querySelectorAll('b,i,s,strike,div')).reverse()) {
    const tag = replacements[node.tagName.toLowerCase()];
    if (tag === 'p' && node.querySelector('p,div,ul,ol,blockquote,pre,h1,h2,h3,h4,h5,h6,figure')) {
      node.replaceWith(...Array.from(node.childNodes));
      continue;
    }
    const replacement = document.createElement(tag);
    for (const attr of Array.from(node.attributes)) replacement.setAttribute(attr.name, attr.value);
    replacement.append(...Array.from(node.childNodes));
    node.replaceWith(replacement);
  }
  const config = { ...getDefaultSanitizationConfig(), ...customConfig };
  const result = DOMPurify.sanitize(template.innerHTML, config);
  return typeof result === 'string' ? result : '';
}

function validateUrl(
  url: string,
  supportedSchemes: string[]
): boolean {
  if (!url) return false;

  const trimmed = url.trim();

  if (!trimmed) return false;

  // Reject embedded control characters and backslashes.
  // Browsers may normalize these when interpreting URLs.
  if (/[\u0000-\u001F\u007F-\u009F\\]/.test(trimmed)) {
    return false;
  }

  // Extract and normalize the actual URL scheme.
  const schemeMatch = trimmed.match(/^([a-z][a-z0-9+.-]*):/i);

  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();

    // Dangerous schemes must never be allowed,
    // regardless of the consumer configuration.
    if (
      scheme === 'javascript' ||
      scheme === 'vbscript' ||
      scheme === 'data' ||
      scheme === 'blob'
    ) {
      return false;
    }

    // Validate HTTP and HTTPS independently.
    if (scheme === 'http' || scheme === 'https') {
      if (!supportedSchemes.includes(scheme)) {
        return false;
      }

      // Require an explicit HTTP/HTTPS URL with a non-empty authority.
      if (!/^https?:\/\/[^/?#\s]+/i.test(trimmed)) {
        return false;
      }

      try {
        const parsedUrl = new URL(trimmed);

        return (
          parsedUrl.protocol === `${scheme}:` &&
          parsedUrl.hostname.length > 0
        );
      } catch {
        return false;
      }
    }

    // Validate mailto and tel independently.
    if (scheme === 'mailto' || scheme === 'tel') {
      return supportedSchemes.includes(scheme);
    }

    // Reject all unsupported explicit schemes.
    return false;
  }

  // Anchor links follow their own configuration.
  if (trimmed.startsWith('#')) {
    return supportedSchemes.includes('anchor');
  }

  // Protocol-relative URLs reference external hosts and
  // must not bypass the explicit HTTP/HTTPS configuration.
  if (trimmed.startsWith('//')) {
    return false;
  }

  // Reject malformed scheme-like prefixes.
  // Colons after a path separator, query or fragment
  // remain valid within relative URLs.
  if (/^[^/?#]*:/.test(trimmed)) {
    return false;
  }

  // Preserve supported relative URL forms.
  if (
    /^\.\.?\//.test(trimmed) ||
    trimmed.startsWith('/') ||
    /^[a-z0-9]/i.test(trimmed)
  ) {
    return supportedSchemes.includes('relative');
  }

  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Formatting Utilities
// ─────────────────────────────────────────────────────────────────────────────

let dialogIdCounter = 0;

/** Returns an id that is unique per dialog instance, so multiple editors never share ids. */
function nextDialogId(prefix: string): string {
  dialogIdCounter += 1;
  return `wx-htmleditor-${prefix}-${dialogIdCounter}`;
}

const DIALOG_FOCUSABLE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]';

/** Focusable elements inside `container` that are enabled and visible, in DOM order. */
function getDialogFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(DIALOG_FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.tabIndex < 0) return false;
    if ((el as HTMLButtonElement | HTMLInputElement).disabled) return false;
    if (el instanceof HTMLInputElement && el.type === 'hidden') return false;
    if (el.closest('[hidden], [inert]')) return false;
    for (let node: HTMLElement | null = el; node && node !== container.parentElement; node = node.parentElement) {
      const style = window.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
}

/**
 * Creates an accessible modal dialog (role="dialog", aria-modal, aria-labelledby),
 * appends it and its backdrop to document.body, moves focus into it, traps
 * Tab/Shift+Tab, and closes on Escape or backdrop click.
 *
 * `close()` runs at most once: it removes listeners and DOM nodes, calls
 * `onClose`, then restores focus to `restoreFocusTo` (if still in the document).
 * Callers must not append the returned elements again.
 */
function createAccessibleDialog(options: {
  id: string;
  title: string;
  content: HTMLElement;
  onClose: () => void;
  restoreFocusTo?: HTMLElement | null;
  initialFocusElement?: HTMLElement;
  trapFocus?: boolean;
}): { container: HTMLElement; backdrop: HTMLElement; close: () => void } {
  const titleId = `${options.id}-title`;
  let isClosed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'wx-htmleditor-dialog-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    z-index: 9999;
  `;

  const container = document.createElement('div');
  container.id = options.id;
  container.className = 'wx-htmleditor-dialog';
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

  container.setAttribute('role', 'dialog');
  container.setAttribute('aria-modal', 'true');
  container.setAttribute('aria-labelledby', titleId);
  // Allows focusing the dialog itself when it has no focusable content.
  container.tabIndex = -1;

  const title = document.createElement('h3');
  title.id = titleId;
  title.textContent = options.title;
  title.style.cssText = 'margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: var(--wx-color-text, #333);';
  container.appendChild(title);

  container.appendChild(options.content);

  // Registered on the document so Escape and the Tab trap also work if focus
  // somehow ends up outside the dialog while it is open.
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }

    if (options.trapFocus && e.key === 'Tab') {
      const focusable = getDialogFocusableElements(container);
      if (focusable.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const focusInside = !!active && container.contains(active);

      if (e.shiftKey) {
        if (!focusInside || active === first || active === container) {
          e.preventDefault();
          last.focus();
        }
      } else if (!focusInside || active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const handleBackdropClick = (e: MouseEvent) => {
    if (e.target === backdrop) close();
  };

  function close() {
    if (isClosed) return;
    isClosed = true;

    document.removeEventListener('keydown', handleKeyDown);
    backdrop.removeEventListener('click', handleBackdropClick);
    backdrop.remove();
    container.remove();

    options.onClose();

    const target = options.restoreFocusTo;
    if (target && target.isConnected) {
      target.focus();
    }
  }

  document.addEventListener('keydown', handleKeyDown);
  backdrop.addEventListener('click', handleBackdropClick);

  document.body.appendChild(backdrop);
  document.body.appendChild(container);

  const initial =
    options.initialFocusElement && container.contains(options.initialFocusElement)
      ? options.initialFocusElement
      : getDialogFocusableElements(container)[0] ?? container;
  initial.focus();

  return { container, backdrop, close };
}

/**
 * Shows an accessible validation error for a dialog field: the message is
 * announced (role="alert") and the field is marked invalid and described by it.
 */
function showDialogFieldError(field: HTMLInputElement, errorEl: HTMLElement, message: string) {
  errorEl.textContent = message;
  errorEl.style.display = 'block';
  field.setAttribute('aria-invalid', 'true');
  field.setAttribute('aria-describedby', errorEl.id);
  field.focus();
}

function clearDialogFieldError(field: HTMLInputElement, errorEl: HTMLElement) {
  errorEl.textContent = '';
  errorEl.style.display = 'none';
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
}

// ─────────────────────────────────────────────────────────────────────────────
// Inline Formatting State
// ─────────────────────────────────────────────────────────────────────────────

type InlineFormat = 'bold' | 'italic' | 'underline' | 'strikethrough';
type ActiveFormats = Record<InlineFormat, boolean>;

const INLINE_FORMATS: InlineFormat[] = ['bold', 'italic', 'underline', 'strikethrough'];
const NO_ACTIVE_FORMATS: ActiveFormats = { bold: false, italic: false, underline: false, strikethrough: false };

function elementHasFormat(el: HTMLElement, format: InlineFormat): boolean {
  const tag = el.tagName.toLowerCase();
  const style = el.style;
  const decoration = `${style.textDecoration} ${style.textDecorationLine}`;
  switch (format) {
    case 'bold':
      return tag === 'strong' || tag === 'b' || style.fontWeight === 'bold' || Number(style.fontWeight) >= 600;
    case 'italic':
      return tag === 'em' || tag === 'i' || style.fontStyle === 'italic';
    case 'underline':
      return tag === 'u' || decoration.includes('underline');
    case 'strikethrough':
      return tag === 'del' || tag === 's' || tag === 'strike' || decoration.includes('line-through');
  }
}

function nodeHasFormat(node: Node, root: HTMLElement, format: InlineFormat): boolean {
  let el: HTMLElement | null = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  while (el && el !== root && root.contains(el)) {
    if (elementHasFormat(el, format)) return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Reads bold/italic/underline/strikethrough state from the DOM around the current
 * selection. A format is active for a collapsed caret when the caret is inside a
 * formatting element, and for a range when every selected text node is formatted.
 * Returns null when the selection is not inside `root` (state is then left unchanged).
 */
function getActiveFormats(root: HTMLElement): ActiveFormats | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;

  const nodes: Node[] = [];
  if (!range.collapsed) {
    const common = range.commonAncestorContainer;
    if (common.nodeType === Node.TEXT_NODE) {
      nodes.push(common);
    } else {
      const walker = document.createTreeWalker(common, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!range.intersectsNode(n)) continue;
        if (n === range.startContainer && range.startOffset >= (n.textContent?.length ?? 0)) continue;
        if (n === range.endContainer && range.endOffset === 0) continue;
        if ((n.textContent ?? '').replace(/\u200B/g, '').trim() === '') continue;
        nodes.push(n);
      }
    }
  }
  if (nodes.length === 0) {
    const { startContainer, startOffset } = range;
    if (startContainer.nodeType === Node.ELEMENT_NODE) {
      const children = startContainer.childNodes;
      nodes.push(children[startOffset] ?? children[startOffset - 1] ?? startContainer);
    } else {
      nodes.push(startContainer);
    }
  }

  const result = { ...NO_ACTIVE_FORMATS };
  for (const format of INLINE_FORMATS) {
    result[format] = nodes.every((n) => nodeHasFormat(n, root, format));
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Full-content deletion
// ─────────────────────────────────────────────────────────────────────────────

/** Non-text content that makes the editor non-empty. */
const MEANINGFUL_ELEMENTS = 'img, video, audio, iframe, object, embed, svg, canvas, hr, input, table';

/** Whitespace and zero-width formatting placeholders are not content. */
const NON_CONTENT_CHAR = /[\s\u200B]/;

/** True when the editor has no text (ignoring whitespace/placeholders) and no media elements. */
function isEditorContentEmpty(root: HTMLElement): boolean {
  const text = (root.textContent ?? '').replace(/\u200B/g, '').trim();
  return text === '' && !root.querySelector(MEANINGFUL_ELEMENTS);
}

/**
 * True when `range` covers every piece of meaningful content in `root` (all text
 * and media elements), i.e. deleting the selection empties the editor. Uses range
 * boundary positions rather than the selected text, so images count too.
 */
function rangeCoversAllContent(range: Range, root: HTMLElement): boolean {
  if (range.collapsed) return false;
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return false;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const text = n.textContent ?? '';
      let first = 0;
      while (first < text.length && NON_CONTENT_CHAR.test(text[first])) first++;
      if (first === text.length) continue;
      let last = text.length;
      while (last > first && NON_CONTENT_CHAR.test(text[last - 1])) last--;
      if (range.comparePoint(n, first) !== 0 || range.comparePoint(n, last) !== 0) return false;
    } else if ((n as Element).matches(MEANINGFUL_ELEMENTS)) {
      const parent = n.parentNode!;
      const index = Array.prototype.indexOf.call(parent.childNodes, n);
      if (range.comparePoint(parent, index) !== 0 || range.comparePoint(parent, index + 1) !== 0) return false;
    }
  }
  return true;
}

/**
 * Remove leftover wrappers (empty lists, headings, formatting elements, zero-width
 * placeholders) after everything was deleted. The browser's own delete command is
 * used so the cleanup stays in the native undo history; it is repeated at most twice
 * because an empty list first collapses to an empty block. Direct DOM removal is the
 * fallback when editing commands are unavailable or something is still left over.
 */
function clearEditorContent(root: HTMLElement) {
  const sel = window.getSelection();
  for (let i = 0; i < 2 && sel && root.innerHTML !== '' && root.innerHTML !== '<br>'; i++) {
    const all = document.createRange();
    all.selectNodeContents(root);
    sel.removeAllRanges();
    sel.addRange(all);
    if (typeof document.execCommand !== 'function' || !document.execCommand('delete')) break;
  }
  if (root.innerHTML !== '') root.innerHTML = '';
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
  height = 300,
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
    'undo', 'redo', 'clearFormat', 'htmlView'
  ],
  customActions = [],
  codeBlockConfig = { languages: ['javascript', 'python', 'html', 'css', 'json', 'bash'] },
  supportedLinkSchemes = ['http', 'https', 'mailto', 'anchor', 'relative'],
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
  const [showHtmlView, setShowHtmlView] = useState(false);
  const [linkValidationError, setLinkValidationError] = useState('');
  const [imageValidationError, setImageValidationError] = useState('');
  const [activeFormats, setActiveFormats] = useState<ActiveFormats>(NO_ACTIVE_FORMATS);
  const [editorState, setEditorState] = useState<EditorState>({
    isEmpty: !value,
    isEditing: false,
  });

  // Refs
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<{ selection?: Selection; range?: Range; startContainer?: Node; endContainer?: Node }>({});
  // Toolbar button that opened the Link/Image dialog (focus returns here on close).
  const dialogTriggerRef = useRef<HTMLElement | null>(null);
  // Closes the currently open Link/Image dialog; used to clean up on unmount.
  const closeActiveDialogRef = useRef<(() => void) | null>(null);

  /**
   * Sync bold/italic/underline/strikethrough toolbar state with the selection.
   * Only updates state when a value actually changes, so it is safe to call from
   * frequent events such as selectionchange.
   */
  const updateActiveFormats = useCallback(() => {
    const root = editorRef.current;
    if (!root) return;
    const next = getActiveFormats(root);
    if (!next) return;
    setActiveFormats((prev) =>
      INLINE_FORMATS.every((format) => prev[format] === next[format]) ? prev : next
    );
  }, []);

  // Track caret and selection changes (keyboard, mouse, programmatic) for toolbar state.
  // getActiveFormats ignores selections outside this editor, so instances stay independent.
  useEffect(() => {
    document.addEventListener('selectionchange', updateActiveFormats);
    return () => {
      document.removeEventListener('selectionchange', updateActiveFormats);
    };
  }, [updateActiveFormats]);

  // Close an open Link/Image dialog if the editor unmounts.
  useEffect(() => {
    return () => {
      closeActiveDialogRef.current?.();
    };
  }, []);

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
      // Save a cloned range and container references for validation
      selectionRef.current = {
        range: range.cloneRange(),
        startContainer: range.startContainer,
        endContainer: range.endContainer,
      };
      return { selection: sel, range };
    }
    return null;
  }, []);

  const restoreSelection = useCallback(() => {
    const { range, startContainer, endContainer } = selectionRef.current;
    if (range && startContainer && endContainer) {
      try {
        // Validate that both range endpoints still belong to the editor
        if (!editorRef.current?.contains(startContainer) || !editorRef.current?.contains(endContainer)) {
          // Range is stale (outside editor), don't restore it
          return;
        }

        // Get the current selection (always use window.getSelection())
        const currentSel = window.getSelection();
        if (!currentSel) return;

        currentSel.removeAllRanges();
        currentSel.addRange(range);
      } catch (e) {
        // Selection restoration failed, that's ok
      }
    }
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // Value Synchronization
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!editorRef.current) return;

    // If this change came from user input, don't update innerHTML
    if (isUserInputRef.current) {
      isUserInputRef.current = false;
      return;
    }

    const currentHTML = editorRef.current.innerHTML;
    const sanitized = sanitizeHtml(value, sanitizationConfig);

    // Only update if content actually changed and is not empty
    if (currentHTML !== sanitized && value !== '') {
      editorRef.current.innerHTML = sanitized;
    }
  }, [value, sanitizationConfig]);

  // ─────────────────────────────────────────────────────────────────────────
  // Input Handling
  // ─────────────────────────────────────────────────────────────────────────

  // Ref to track if content change is from user input
  const isUserInputRef = useRef(false);
  // Set by onKeyDown when Backspace/Delete is pressed with all content selected;
  // consumed by the next handleInput (after the browser's native deletion).
  const fullDeletePendingRef = useRef(false);
  // True while clearEditorContent runs, so its own input events are ignored.
  const isResettingRef = useRef(false);

  const handleInput = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      isUserInputRef.current = true;
      const root = e.currentTarget;

      // Everything was deleted: browsers can leave empty formatting wrappers, list
      // containers, headings or zero-width placeholders behind and keep the typing
      // style. Reset to the initial empty state instead.
      // Input events fired by the cleanup's own editing commands are ignored.
      if (isResettingRef.current) return;

      if (fullDeletePendingRef.current) {
        fullDeletePendingRef.current = false;
        if (isEditorContentEmpty(root)) {
          isResettingRef.current = true;
          try {
            clearEditorContent(root);
          } finally {
            isResettingRef.current = false;
          }
          onChange?.('');
          setEditorState((prev) => ({ ...prev, isEmpty: true }));
          setCurrentBlockFormat('p');
          selectionRef.current = {};
          setActiveFormats(NO_ACTIVE_FORMATS);
          // Caret inside the empty editor; a new selection also drops any
          // browser-retained typing style.
          const sel = window.getSelection();
          if (sel) {
            const caret = document.createRange();
            caret.setStart(root, 0);
            caret.collapse(true);
            sel.removeAllRanges();
            sel.addRange(caret);
          }
          saveSelection();
          updateActiveFormats();
          return;
        }
      }

      const content = root.innerHTML;
      const sanitized = sanitizeHtml(content, sanitizationConfig);
      onChange?.(sanitized);

      // Update editor state
      const isEmpty = !sanitized || sanitized === '<br>' || sanitized === '<p><br></p>';
      setEditorState((prev) => ({ ...prev, isEmpty }));

      // Detect and update current block format
      detectCurrentBlockFormat();
    },
    [onChange, sanitizationConfig, detectCurrentBlockFormat, saveSelection, updateActiveFormats]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Formatting Actions
  // ─────────────────────────────────────────────────────────────────────────

  const applyFormat = useCallback((command: string, valueArg?: string) => {
    if (disabled || readOnly) return;

    // Special handling for removeFormat to preserve links
    if (command === 'removeFormat') {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      editorRef.current?.focus();

      // Get the selection range
      const range = sel.getRangeAt(0);
      const contents = range.extractContents();

      // Create a temporary container to strip formatting while preserving links
      const temp = document.createElement('div');
      temp.appendChild(contents.cloneNode(true));

      // Remove all formatting tags except links
      const stripFormatting = (node: Node): DocumentFragment => {
        const fragment = document.createDocumentFragment();

        for (let i = 0; i < node.childNodes.length; i++) {
          const child = node.childNodes[i];

          if (child.nodeType === Node.TEXT_NODE) {
            fragment.appendChild(child.cloneNode(true));
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            const el = child as HTMLElement;

            // Keep links
            if (el.tagName.toLowerCase() === 'a') {
              fragment.appendChild(el.cloneNode(true));
            } else {
              // Strip formatting tags but keep their content and recursively process
              const stripped = stripFormatting(child);
              fragment.appendChild(stripped);
            }
          }
        }

        return fragment;
      };

      const stripped = stripFormatting(temp);
      range.insertNode(stripped);
      handleInput({ currentTarget: editorRef.current } as any);
      updateActiveFormats();
      return;
    }

    const sel = window.getSelection();
    editorRef.current?.focus();

    // For inline formatting (bold, italic, underline, strikethrough)
    const inlineCommands = ['bold', 'italic', 'underline', 'strikethrough'];
    if (inlineCommands.includes(command)) {
      restoreSelection();

      const hasSelection = sel && sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed;

      if (hasSelection) {
        // Selection exists: apply format directly (which will toggle on/off)
        document.execCommand(command, false);
      } else {
        // Collapsed cursor: check if we're inside the formatting element
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const tagMap: { [key: string]: string } = {
            'bold': 'strong',
            'italic': 'em',
            'underline': 'u',
            'strikethrough': 'del',
          };

          const tagName = tagMap[command];
          if (tagName) {
            // Check if cursor is inside a formatting element of this type
            let currentNode: Node | null = range.startContainer;
            let isInsideFormat = false;

            while (currentNode && currentNode !== editorRef.current) {
              if (currentNode.nodeType === Node.ELEMENT_NODE && (currentNode as Element).tagName.toLowerCase() === tagName) {
                isInsideFormat = true;
                break;
              }
              currentNode = currentNode.parentNode;
            }

            if (isInsideFormat) {
              // We're inside the formatting element, remove it
              const formatEl = currentNode as HTMLElement;
              const parentEl = formatEl.parentNode;
              if (parentEl) {
                // Save cursor position relative to the formatting element
                const cursorOffset = range.startOffset;
                const cursorContainer = range.startContainer;
                // If the caret sits directly in the formatting element (e.g. right after
                // toggling it on), that element is removed below; remember its index so
                // the caret can be placed at the same spot in the parent instead.
                const caretInFormatEl = cursorContainer === formatEl;
                const formatElIndex = Array.prototype.indexOf.call(parentEl.childNodes, formatEl);

                // Extract all children from formatting element
                while (formatEl.firstChild) {
                  parentEl.insertBefore(formatEl.firstChild, formatEl);
                }
                parentEl.removeChild(formatEl);

                // Restore cursor at the same position
                try {
                  const newRange = document.createRange();
                  if (caretInFormatEl) {
                    newRange.setStart(parentEl, formatElIndex + cursorOffset);
                  } else {
                    newRange.setStart(cursorContainer, cursorOffset);
                  }
                  newRange.collapse(true);
                  sel.removeAllRanges();
                  sel.addRange(newRange);
                } catch (e) {
                  // If cursor restoration fails, just focus the editor
                  editorRef.current?.focus();
                }
              }
            } else {
              // Not inside formatting element, wrap cursor with formatting tag
              const formatEl = document.createElement(tagName);
              formatEl.appendChild(document.createTextNode('\u200B')); // Zero-width space as placeholder

              // Insert the formatting element at cursor
              range.insertNode(formatEl);

              // Move cursor inside the formatting element
              const newRange = document.createRange();
              newRange.setStart(formatEl, 0);
              newRange.collapse(true);
              sel.removeAllRanges();
              sel.addRange(newRange);
            }
          }
        }
      }
    } else {
      // For block-level and other commands, use standard execCommand
      document.execCommand(command, false, valueArg);
    }

    // Sync toolbar pressed state with the result of the command
    updateActiveFormats();

    // Update formatting state
    detectCurrentBlockFormat();
  }, [disabled, readOnly, detectCurrentBlockFormat, handleInput, updateActiveFormats, restoreSelection]);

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

    // Toolbar button that opened the dialog (falls back to the focused element)
    const openingButton = dialogTriggerRef.current ?? (document.activeElement as HTMLElement | null);
    const dialogId = nextDialogId('image-dialog');

    // Check if cursor is on an existing image
    const sel = window.getSelection();
    let selectedImg: HTMLImageElement | null = null;
    let editingMode = false;

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      // Check if selection contains or is an image
      const container = range.commonAncestorContainer;
      selectedImg = (container.nodeType === Node.ELEMENT_NODE ? container as Element : container.parentElement)?.querySelector('img') as HTMLImageElement | null;

      // Also check if the selection is directly on an image
      if (!selectedImg && range.toString() === '') {
        const startNode = range.startContainer;
        if (startNode.nodeType === Node.ELEMENT_NODE && (startNode as HTMLElement).tagName === 'IMG') {
          selectedImg = startNode as HTMLImageElement;
        } else if (startNode.parentElement?.tagName === 'IMG') {
          selectedImg = startNode.parentElement as HTMLImageElement;
        }
      }
    }

    if (selectedImg) {
      editingMode = true;
    }

    // Save selection before opening dialog
    saveSelection();

    // Build form
    const form = document.createElement('form');
    form.style.cssText = 'display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;';

    // Image URL label and input
    const srcLabel = document.createElement('label');
    srcLabel.htmlFor = `${dialogId}-src`;
    srcLabel.textContent = 'Image URL';
    srcLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(srcLabel);

    const srcInput = document.createElement('input');
    srcInput.id = `${dialogId}-src`;
    srcInput.type = 'text';
    srcInput.value = selectedImg ? selectedImg.src : '';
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

    // Alt text label and input
    const altLabel = document.createElement('label');
    altLabel.htmlFor = `${dialogId}-alt`;
    altLabel.textContent = 'Alt Text (Accessibility)';
    altLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(altLabel);

    const altInput = document.createElement('input');
    altInput.id = `${dialogId}-alt`;
    altInput.type = 'text';
    altInput.value = selectedImg ? selectedImg.alt : '';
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

    // Caption label and input
    const captionLabel = document.createElement('label');
    captionLabel.htmlFor = `${dialogId}-caption`;
    captionLabel.textContent = 'Caption (Optional)';
    captionLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(captionLabel);

    const captionInput = document.createElement('input');
    captionInput.id = `${dialogId}-caption`;
    captionInput.type = 'text';
    // Check if image is in a figure with figcaption
    let existingCaption = '';
    if (selectedImg && selectedImg.parentElement?.tagName === 'FIGURE') {
      const figCaption = selectedImg.parentElement.querySelector('figcaption');
      existingCaption = figCaption?.textContent || '';
    }
    captionInput.value = existingCaption;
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

    // Error message (announced to assistive technology)
    const errorDiv = document.createElement('div');
    errorDiv.id = `${dialogId}-error`;
    errorDiv.setAttribute('role', 'alert');
    errorDiv.style.cssText = `
      padding: 8px 12px;
      background-color: #fee2e2;
      border: 1px solid #fca5a5;
      border-radius: 4px;
      color: #991b1b;
      font-size: 13px;
      display: none;
      margin-bottom: 16px;
    `;

    // Buttons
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
    insertBtn.textContent = editingMode ? 'Update' : 'Insert';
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

    buttonGroup.appendChild(cancelBtn);
    buttonGroup.appendChild(insertBtn);

    // Build content wrapper
    const content = document.createElement('div');
    content.appendChild(form);
    content.appendChild(errorDiv);
    content.appendChild(buttonGroup);

    // Create accessible dialog with focus restoration
    const { close } = createAccessibleDialog({
      id: dialogId,
      title: editingMode ? 'Edit Image' : 'Insert Image',
      content,
      onClose: () => {
        setImageValidationError('');
        closeActiveDialogRef.current = null;
        dialogTriggerRef.current = null;
      },
      restoreFocusTo: openingButton,
      initialFocusElement: srcInput,
      trapFocus: true,
    });
    closeActiveDialogRef.current = close;
    srcInput.addEventListener('input', () => clearDialogFieldError(srcInput, errorDiv));

    // Button handlers - just call close, don't call onClose again
    cancelBtn.onclick = close;

    insertBtn.onclick = () => {
      const src = srcInput.value.trim();
      if (!src) {
        const err = 'Image URL is required';
        setImageValidationError(err);
        showDialogFieldError(srcInput, errorDiv, err);
        return;
      }

      // Handle editing mode
      if (editingMode && selectedImg) {
        // Update existing image
        selectedImg.src = src;
        selectedImg.alt = altInput.value || '';

        // Update or create caption
        const figure = selectedImg.parentElement?.tagName === 'FIGURE' ? selectedImg.parentElement : null;

        if (captionInput.value) {
          if (figure) {
            let figcaption = figure.querySelector('figcaption');
            if (!figcaption) {
              figcaption = document.createElement('figcaption');
              figure.appendChild(figcaption);
            }
            figcaption.textContent = captionInput.value;
          } else {
            // Convert to figure with caption
            const newFigure = document.createElement('figure');
            const newImg = document.createElement('img');
            newImg.src = src;
            newImg.alt = altInput.value || '';
            newFigure.appendChild(newImg);
            const figcaption = document.createElement('figcaption');
            figcaption.textContent = captionInput.value;
            newFigure.appendChild(figcaption);
            selectedImg.parentNode?.replaceChild(newFigure, selectedImg);
          }
        } else if (figure && !captionInput.value) {
          // Remove caption if it exists
          const figcaption = figure.querySelector('figcaption');
          if (figcaption) figcaption.remove();
        }

        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
        close();
        setImageValidationError('');
        return;
      }

      // Handle insert mode
      restoreSelection();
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
      close();
      setImageValidationError('');
    };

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
  }, [disabled, readOnly, onImageInsert, saveSelection, restoreSelection, handleInput]);

  const handleLink = useCallback(() => {
    if (disabled || readOnly) return;

    // Toolbar button that opened the dialog (falls back to the focused element)
    const openingButton = dialogTriggerRef.current ?? (document.activeElement as HTMLElement | null);
    const dialogId = nextDialogId('link-dialog');

    saveSelection();

    const sel = window.getSelection();
    const selectedText = sel ? sel.toString() : '';

    // Detect if cursor is inside an existing link
    let selectedLink: HTMLAnchorElement | null = null;
    let editingMode = false;

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const container = range.commonAncestorContainer;
      selectedLink = (container.nodeType === Node.ELEMENT_NODE ? container as Element : container.parentElement)?.closest('a') as HTMLAnchorElement;
    }

    if (selectedLink) {
      editingMode = true;
    }

    // Build form content
    const form = document.createElement('form');
    form.style.cssText = 'display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;';

    // URL label and input
    const urlLabel = document.createElement('label');
    urlLabel.textContent = 'URL';
    urlLabel.htmlFor = `${dialogId}-url`;
    urlLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(urlLabel);

    const urlInput = document.createElement('input');
    urlInput.id = `${dialogId}-url`;
    urlInput.type = 'text';
    urlInput.value = selectedLink ? selectedLink.href : '';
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

    // Link text label and input
    const textLabel = document.createElement('label');
    textLabel.textContent = 'Link Text';
    textLabel.htmlFor = `${dialogId}-text`;
    textLabel.style.cssText = 'font-size: 13px; font-weight: 500; color: var(--wx-color-text, #333);';
    form.appendChild(textLabel);

    const textInput = document.createElement('input');
    textInput.id = `${dialogId}-text`;
    textInput.type = 'text';
    textInput.value = selectedLink ? selectedLink.textContent || '' : (selectedText || '');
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

    // Checkbox for new tab
    const checkboxContainer = document.createElement('label');
    checkboxContainer.style.cssText = 'display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px;';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selectedLink ? selectedLink.target === '_blank' : false;
    checkbox.style.cssText = 'cursor: pointer;';
    checkboxContainer.appendChild(checkbox);

    const checkboxLabel = document.createElement('span');
    checkboxLabel.textContent = 'Open in new tab';
    checkboxLabel.style.cssText = 'color: var(--wx-color-text, #333);';
    checkboxContainer.appendChild(checkboxLabel);

    form.appendChild(checkboxContainer);

    // Error message (announced to assistive technology)
    const errorDiv = document.createElement('div');
    errorDiv.id = `${dialogId}-error`;
    errorDiv.setAttribute('role', 'alert');
    errorDiv.style.cssText = `
      padding: 8px 12px;
      background-color: #fee2e2;
      border: 1px solid #fca5a5;
      border-radius: 4px;
      color: #991b1b;
      font-size: 13px;
      display: none;
      margin-bottom: 16px;
    `;

    // Buttons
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
    insertBtn.textContent = editingMode ? 'Update' : 'Insert';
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

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = 'Remove Link';
    removeBtn.style.cssText = `
      padding: 8px 16px;
      border: 1px solid #dc2626;
      background-color: white;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      color: #dc2626;
      font-weight: 500;
      transition: all 0.2s ease;
      display: ${editingMode ? 'block' : 'none'};
    `;
    removeBtn.onmouseover = () => { removeBtn.style.backgroundColor = '#fee2e2'; };
    removeBtn.onmouseout = () => { removeBtn.style.backgroundColor = 'white'; };

    buttonGroup.appendChild(cancelBtn);
    buttonGroup.appendChild(removeBtn);
    buttonGroup.appendChild(insertBtn);

    // Build content wrapper
    const content = document.createElement('div');
    content.appendChild(form);
    content.appendChild(errorDiv);
    content.appendChild(buttonGroup);

    // Create accessible dialog with focus restoration
    const { close } = createAccessibleDialog({
      id: dialogId,
      title: editingMode ? 'Edit Link' : 'Insert Link',
      content,
      onClose: () => {
        setLinkValidationError('');
        closeActiveDialogRef.current = null;
        dialogTriggerRef.current = null;
      },
      restoreFocusTo: openingButton,
      initialFocusElement: urlInput,
      trapFocus: true,
    });
    closeActiveDialogRef.current = close;
    urlInput.addEventListener('input', () => clearDialogFieldError(urlInput, errorDiv));

    // Button handlers - just call close, don't call onClose again
    cancelBtn.onclick = close;

    removeBtn.onclick = () => {
      if (selectedLink) {
        // Remove the link but keep its text
        const text = document.createTextNode(selectedLink.textContent || '');
        selectedLink.parentNode?.replaceChild(text, selectedLink);
        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
      }
      close();
      setLinkValidationError('');
    };

    insertBtn.onclick = () => {
      const url = urlInput.value.trim();
      if (!url) {
        const err = 'URL is required';
        setLinkValidationError(err);
        showDialogFieldError(urlInput, errorDiv, err);
        return;
      }
      if (!validateUrl(url, supportedLinkSchemes)) {
        const err = `URL scheme not supported: ${url}`;
        setLinkValidationError(err);
        showDialogFieldError(urlInput, errorDiv, err);
        return;
      }

      // Handle editing mode
      if (editingMode && selectedLink) {
        // Update existing link
        selectedLink.href = url;
        selectedLink.textContent = textInput.value || 'link';
        if (checkbox.checked) {
          selectedLink.target = '_blank';
          selectedLink.rel = 'noopener noreferrer';
        } else {
          selectedLink.removeAttribute('target');
          selectedLink.removeAttribute('rel');
        }

        editorRef.current?.focus();
        handleInput({ currentTarget: editorRef.current } as any);
        close();
        setLinkValidationError('');
        return;
      }

      // Restore selection before inserting
      restoreSelection();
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
      close();
      setLinkValidationError('');
    };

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
        const escapeText = (line: string) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        html = text
          .split(/\r?\n/)
          .map((line) => `<p>${escapeText(line) || '<br>'}</p>`)
          .join('');
      }

      if (html) {
        const sanitized = sanitizeHtml(html, sanitizationConfig);
        const template = document.createElement('template');
        template.innerHTML = sanitized;
        for (const link of Array.from(template.content.querySelectorAll('a'))) {
          const href = link.getAttribute('href');
          if (href && !validateUrl(href, supportedLinkSchemes)) link.removeAttribute('href');
          if (link.getAttribute('target')?.toLowerCase() === '_blank') link.setAttribute('rel', 'noopener noreferrer');
        }
        document.execCommand('insertHTML', false, sanitizeHtml(template.innerHTML, sanitizationConfig));
      } else if (text) {
        document.execCommand('insertText', false, text);
      }
    },
    [disabled, readOnly, sanitizationConfig, supportedLinkSchemes]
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
      htmlView: {
        title: 'HTML View',
        icon: <HtmlSourceIcon size={18} />,
        onClick: () => setShowHtmlView(true),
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

    // Pressed state for toggle buttons comes from activeFormats, which is kept in sync
    // with the caret/selection (selectionchange, key/mouse events, and after commands).
    const isInlineFormat = (item: string): item is InlineFormat =>
      (INLINE_FORMATS as string[]).includes(item);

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

          const isToggleButton = isInlineFormat(item);
          const isPressed = isToggleButton ? activeFormats[item] : false;

          return (
            <button
              key={item}
              type="button"
              className={`wx-htmleditor-toolbar-btn ${
                isPressed ? 'wx-htmleditor-toolbar-btn-active' : ''
              }`}
              onMouseDown={(e) => {
                e.preventDefault();
                saveSelection();
              }}
              onClick={(e) => {
                e.preventDefault();
                // Remember the trigger so Link/Image dialogs can return focus to it
                dialogTriggerRef.current = e.currentTarget;
                // Keep the caret/selection across editor.focus(): capture it while it is
                // still inside the editor (mouse or keyboard activation), then restore it.
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).startContainer)) {
                  saveSelection();
                }
                editorRef.current?.focus();
                restoreSelection();
                config.onClick();
                if (item !== 'link' && item !== 'image') dialogTriggerRef.current = null;
                // Sync aria-pressed / active styling with the new selection state
                updateActiveFormats();
              }}
              title={config.title}
              disabled={disabled || readOnly}
              aria-label={config.title}
              aria-pressed={isToggleButton ? isPressed : undefined}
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
            onClick={() => {
              action.onClick({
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
              });
            }}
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
            setTimeout(() => {
              detectCurrentBlockFormat();
              updateActiveFormats();
            }, 0);
          }}
          onKeyUp={() => {
            // Detect block format when cursor moves via keyboard
            setTimeout(() => {
              detectCurrentBlockFormat();
              // Sync toolbar aria-pressed state
              updateActiveFormats();
            }, 0);
          }}
          onMouseUp={() => {
            // Detect block format and update formatting state when cursor moves via mouse
            setTimeout(() => {
              detectCurrentBlockFormat();
              // Sync toolbar aria-pressed state
              updateActiveFormats();
            }, 0);
          }}
          onKeyDown={(e) => {
            // Backspace/Delete with all content selected: let the browser delete natively,
            // then handleInput resets the editor if it is left empty.
            fullDeletePendingRef.current = false;
            if (
              (e.key === 'Backspace' || e.key === 'Delete') &&
              !disabled && !readOnly &&
              !e.nativeEvent.isComposing && e.keyCode !== 229
            ) {
              const sel = window.getSelection();
              if (sel && sel.rangeCount > 0 && editorRef.current) {
                fullDeletePendingRef.current = rangeCoversAllContent(sel.getRangeAt(0), editorRef.current);
              }
            }

            // Handle Enter key to exit lists on empty list items.
            // Only plain Enter (no Shift/Ctrl/Alt/Meta), outside IME composition, with a
            // collapsed caret, in an editable editor; everything else keeps browser behaviour.
            const isPlainEnter =
              e.key === 'Enter' &&
              !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey &&
              !e.nativeEvent.isComposing && e.keyCode !== 229;
            if (isPlainEnter && !disabled && !readOnly) {
              const sel = window.getSelection();
              if (sel && sel.rangeCount > 0 && sel.getRangeAt(0).collapsed) {
                const range = sel.getRangeAt(0);
                const container = range.startContainer;
                const element =
                  container.nodeType === Node.ELEMENT_NODE
                    ? (container as Element)
                    : container.parentElement;
                const parentLi = element?.closest('li');

                if (parentLi && editorRef.current?.contains(parentLi)) {
                  // Check if the list item is empty or only has whitespace. Zero-width
                  // spaces are formatting placeholders (see applyFormat), not content.
                  const text = (parentLi.textContent ?? '')
                    .replace(/\u200B/g, '')
                    .trim();
                  if (
                    text === '' &&
                    !parentLi.querySelector('img, figure, ul, ol')
                  ) {
                    // Exit the list by converting empty li to paragraph
                    e.preventDefault();

                    const list = parentLi.closest('ul, ol');

                    if (list && list.parentElement) {
                      // Create a new paragraph after the list
                      const newPara = document.createElement('p');
                      newPara.appendChild(document.createTextNode('\u200B'));

                      // Insert after the list
                      list.parentElement.insertBefore(newPara, list.nextSibling);

                      // Remove the empty list item
                      parentLi.remove();

                      // If list is now empty, remove it
                      if (list.children.length === 0) {
                        list.remove();
                      }

                      // Focus and position cursor in the new paragraph
                      const newRange = document.createRange();
                      newRange.setStart(newPara, 0);
                      newRange.collapse(true);
                      sel.removeAllRanges();
                      sel.addRange(newRange);

                      // Trigger input event to update value
                      handleInput({ currentTarget: editorRef.current } as any);
                      saveSelection();
                      updateActiveFormats();
                    }
                  }
                }
              }
            }
          }}
          onPaste={handlePaste}
          className="wx-htmleditor-content"
          style={{ height: `${height}px`, overflowY: 'auto' }}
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

      {/* HTML View Modal */}
      {showHtmlView && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
          }}
          onClick={() => setShowHtmlView(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              padding: '24px',
              width: '60vw',
              maxHeight: '90vh',
              overflow: 'auto',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>
              HTML View
            </h3>
            <pre
              style={{
                backgroundColor: '#1e1e1e',
                color: '#d4d4d4',
                padding: '12px',
                borderRadius: '4px',
                overflow: 'auto',
                maxHeight: '70vh',
                fontFamily: "'Courier New', monospace",
                fontSize: '13px',
                lineHeight: '1.4',
              }}
            >
              {editorRef.current?.innerHTML || ''}
            </pre>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => setShowHtmlView(false)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid var(--wx-color-border, #e5e7eb)',
                  backgroundColor: 'white',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
