# @waysnx/ui-core — AI Agent Guide

> **Part of the WaysNX UI Kit.** Full integration guide: see [`@waysnx/ui-kit` LLM.md](https://www.npmjs.com/package/@waysnx/ui-kit) or install `@waysnx/ui-kit` and read its `LLM.md`.

---

## ⭐ What this package does

Base UI primitives — 25+ components including Input, Button, Select, DatePicker, FileUpload, and more. Use these for **standalone, non-form controls** (e.g. a search box, a toolbar button, a standalone toggle).

> **For forms** (multiple fields + submit): use `DynamicForm` from `@waysnx/ui-form-builder` with a JSON schema + layout. Do NOT hand-assemble forms from these primitives.

---

## Package info

- **npm:** `@waysnx/ui-core` v1.3.0
- **Peer deps:** `react >=18`, `react-dom >=18`, `react-datepicker ^8.0.0`
- **CSS (required):** `import '@waysnx/ui-core/dist/index.css'`
- **Also import:** `import 'react-datepicker/dist/react-datepicker.css'` (for DatePicker)

---

## Date and time pickers

`DatePicker`, `DateRangePicker`, `DateTimePicker`, and `TimePicker` share one dynamic import of `react-datepicker`. Loading starts when the first picker renders. Keep the peer dependency and CSS imports. No application-level lazy-loading wrapper or Vite alias is needed.

Use the following formats to keep the input and time dropdown on the same clock.

| Component | Prop | 12-hour (default) | 24-hour example |
|-----------|------|-------------------|-----------------|
| `DateTimePicker` | `dateFormat` | `MM/dd/yyyy h:mm aa` | `dd/MM/yyyy HH:mm` |
| `TimePicker` | `timeFormat` | `h:mm aa` | `HH:mm` |

For example, the same afternoon time appears as `2:30 PM` or `14:30`. Both components use `timeIntervals` to set the minutes between options (default `15`).

## Exported components

Each exports the component + a `<Name>Props` interface.

| Component | Import | Purpose |
|-----------|--------|---------|
| `Button` | `import { Button } from '@waysnx/ui-core'` | 5 variants: primary, secondary, destructive, outline, ghost |
| `Input` | `import { Input } from '@waysnx/ui-core'` | Text input with label, hint, error, password toggle, masking |
| `Currency` | `import { Currency } from '@waysnx/ui-core'` | Formatted currency input |
| `Textarea` | `import { Textarea } from '@waysnx/ui-core'` | Multi-line text |
| `Checkbox` | `import { Checkbox } from '@waysnx/ui-core'` | Single or group (+ `CheckboxOption`) |
| `Radio` | `import { Radio } from '@waysnx/ui-core'` | Radio group (+ `RadioOption`) |
| `Switch` | `import { Switch } from '@waysnx/ui-core'` | Toggle switch |
| `Select` | `import { Select } from '@waysnx/ui-core'` | Dropdown (+ `SelectOption`) |
| `Autocomplete` | `import { Autocomplete } from '@waysnx/ui-core'` | Searchable dropdown (+ `AutocompleteOption`) |
| `DatePicker` | `import { DatePicker } from '@waysnx/ui-core'` | Date selection |
| `DateRangePicker` | `import { DateRangePicker } from '@waysnx/ui-core'` | Date range |
| `DateTimePicker` | `import { DateTimePicker } from '@waysnx/ui-core'` | Date + time |
| `TimePicker` | `import { TimePicker } from '@waysnx/ui-core'` | Time only |
| `FileUpload` | `import { FileUpload } from '@waysnx/ui-core'` | Drag-drop file upload with preview |
| `HtmlEditor` | `import { HtmlEditor } from '@waysnx/ui-core'` | Enterprise-ready rich text editor with formatting, media, links, security (see detailed guide below) |
| `HtmlContent` | `import { HtmlContent } from '@waysnx/ui-core'` | Sanitized HTML renderer |
| `Hidden` | `import { Hidden } from '@waysnx/ui-core'` | Hidden field |
| `Link` | `import { Link } from '@waysnx/ui-core'` | Styled link |
| `Tree` | `import { Tree } from '@waysnx/ui-core'` | Tree view (+ `TreeNode`) |
| `Slider` | `import { Slider } from '@waysnx/ui-core'` | Range slider |
| `ErrorMessage` | `import { ErrorMessage } from '@waysnx/ui-core'` | Error display |
| `SpeechToTextTextarea` | `import { SpeechToTextTextarea } from '@waysnx/ui-core'` | Voice-to-text textarea |
| `IFrame` | `import { IFrame } from '@waysnx/ui-core'` | Sandboxed iframe |
| `Image` | `import { Image } from '@waysnx/ui-core'` | Image with fit/caption |

## Exported utilities

| Export | Purpose |
|--------|---------|
| `useDebounce(value, delay)` | Debounce hook |
| `validateRequired`, `validateEmail`, `validatePattern`, `validateMinLength`, `validateMaxLength`, `validateMin`, `validateMax`, `runValidations` | Validation helpers |
| `TranslationProvider`, `useTranslation` | Re-exported from `@waysnx/ui-i18n` |

---

## Key prop interfaces

### Button
```ts
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode; // required
  variant?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  className?: string;
  ariaLabel?: string;
  ariaPressed?: boolean;
  testId?: string;
}
```

### Input
```ts
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  showPasswordToggle?: boolean;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  onValidation?: (isValid: boolean) => void;
  errorMessage?: string;
  mask?: boolean | string;
  thousandSeparator?: string;
  decimalSeparator?: string;
  decimalScale?: number;
  allowNegative?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  testId?: string;
}
```

### Select
```ts
interface SelectProps {
  label?: string;
  options?: SelectOption[];
  placeholder?: string;
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  preserveValueType?: false;
  multiple?: boolean;
  searchable?: boolean;
  error?: string;       // Shows red border + error text below the dropdown
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  // ... plus async/xref options
}
interface TypedSelectProps extends Omit<SelectProps, 'preserveValueType' | 'value' | 'onChange'> {
  preserveValueType: true;
  value?: string | number | Array<string | number>;
  onChange?: (value: string | number | Array<string | number>) => void;
}
interface SelectOption { label: string; value: string | number; }
```

Standalone Select emits strings and string arrays by default. Set `preserveValueType={true}` for schema-driven controls that must preserve numeric or mixed values. `placeholder` replaces the default translated placeholder.

### Radio
```ts
interface RadioProps {
  label?: string;
  name: string;
  options?: RadioOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  disabled?: boolean;
  columns?: number;
  error?: string;       // Shows red border around group + error text below
  ariaDescribedBy?: string;
  // ... plus async/xref options
}
interface RadioOption { label: string; value: string | number; }
```

### Checkbox
```ts
interface CheckboxProps {
  // Single checkbox mode
  label?: string;
  checked?: boolean;
  onChange?: (checked: boolean | (string | number)[]) => void;
  disabled?: boolean;
  error?: string;       // Shows red border around group + error text below

  // Checkbox group mode
  options?: CheckboxOption[];
  value?: (string | number)[];
  columns?: number;
  groupLabel?: string;
  // ... plus async/xref options
}
interface CheckboxOption { label: string; value: string | number; }

When `groupLabel` is provided, Checkbox renders group mode even when its options are empty or still loading. Omit `groupLabel` for the standalone boolean checkbox mode.
```

### FileUpload
```ts
interface FileUploadProps {
  label?: string;
  accept?: string;
  multiple?: boolean;
  maxSize?: number; // bytes
  onChange?: (files: File[] | string[]) => void;
  onError?: (error: string) => void;
  format?: 'blob' | 'binary';
  showPreview?: boolean;
  autoUpload?: boolean;
  browseButtonText?: string;
  uploadedFiles?: Array<{ name: string; url: string }>;
  onUpload?: (files: File[]) => void;
  onDelete?: (file: { name: string; url: string }) => void;
  uploadStatus?: 'idle' | 'uploading' | 'success' | 'error';
  uploadProgress?: number;
  testId?: string;
}
```

All visible FileUpload text is translatable via `@waysnx/ui-i18n`:

| Translation Key | Default (English) | Shown where |
|---|---|---|
| `fileUpload.dropHere` | `"Drop files here or"` | Drop zone primary text |
| `fileUpload.browse` | `"Browse File"` | Drop zone browse text (also overridable via `browseButtonText` prop) |
| `fileUpload.accepted` | `"Accepted:"` | Accepted types label |
| `fileUpload.maxSize` | `"Max size:"` | Max size label |
| `fileUpload.uploading` | `"Uploading..."` | Upload progress status |
| `fileUpload.uploaded` | `"Uploaded"` | Upload success status |
| `fileUpload.uploadFailed` | `"Upload failed"` | Upload error status |
| `fileUpload.readyToUpload` | `"Ready to upload"` | Manual upload mode status |
| `fileUpload.upload` | `"Upload"` | Manual upload button |
| `fileUpload.uploadedFiles` | `"Uploaded Files:"` | Section header for pre-existing server files |
| `fileUpload.uploadedFilesRegion` | `"Uploaded files"` | `aria-label` on the uploaded files region |
```

---

## HtmlEditor — Detailed Guide

The `HtmlEditor` is an enterprise-ready rich text editor with comprehensive formatting, media integration, link management, and mandatory XSS protection. Features a modern compact **icon-based toolbar** with smart dropdown menus for block formatting and code language selection.

### Basic Usage

```tsx
import { HtmlEditor } from '@waysnx/ui-core';

export function ArticleEditor() {
  const [html, setHtml] = useState('');

  return (
    <HtmlEditor
      label="Article Content"
      value={html}
      onChange={setHtml}
      placeholder="Start writing..."
      minHeight={400}
    />
  );
}
```

By default, HtmlEditor includes these toolbar actions: **bold**, **italic**, **underline**, **strikethrough**, **h1**, **h2**, **h3**, **p**, **ul**, **ol**, **blockquote**, **link**, **undo**, and **redo**.

### Props Interface

```ts
interface HtmlEditorProps {
  label?: string;                           // Accessibility label
  value?: string;                           // Current HTML value
  onChange?: (value: string) => void;       // Called when content changes
  placeholder?: string;                     // Placeholder text
  hint?: string;                            // Helper text below editor
  error?: string;                           // Error message
  disabled?: boolean;                       // Disable editing
  readOnly?: boolean;                       // Read-only mode
  minHeight?: number;                       // Minimum editor height (px) [deprecated; use height]
  height?: number;                          // Fixed editor height (px) [default: 300px]
  toolbar?: ToolbarGroup[];                 // Toolbar configuration
  customActions?: CustomToolbarAction[];    // Custom toolbar actions
  codeBlockConfig?: CodeBlockConfig;        // Code block language config
  supportedLinkSchemes?: string[];          // Safe URL schemes
  onImageInsert?: (callback) => void;       // Custom media picker integration
  onLinkInsert?: (selection, callback) => void; // Custom link dialog
  sanitizationConfig?: DOMPurifyConfig;     // Sanitization settings
  id?: string;
  className?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  testId?: string;
}
```

**Height behavior:**
- `height` prop sets a fixed editor height with vertical scrolling (default: 300px)
- Content scrolls inside the editor when exceeding the configured height
- Toolbar remains visible and stationary while content scrolls
- `minHeight` is deprecated but preserved for backward compatibility (not applied by default)

### Toolbar Actions

**Icon-Based Toolbar with Smart Dropdowns:**

The toolbar uses modern icon buttons with tooltips. Block formatting (Paragraph, Heading 1–6) is presented as a **compact dropdown** instead of individual buttons, saving horizontal space while maintaining full functionality.

**Default toolbar configuration includes:**
- **Text formatting:** bold, italic, underline, strikethrough (icon buttons with tooltips)
- **Block formatting dropdown:** Paragraph, Heading 1–6 (single dropdown button with icon)
- **Lists:** bullet list, numbered list (icon buttons)
- **Block elements:** blockquote (icon button)
- **Links:** link (icon button)
- **History:** undo, redo (icon buttons)

All icon buttons show a tooltip on hover or when focused, ensuring discoverability without text clutter. The toolbar remains compact and responsive.

**All formatting actions are optional and can be customized:**

| Action | Type | Description | Presentation |
|--------|------|-------------|--------------|
| `'bold'` | Formatting | Bold text (`<strong>`) | Icon button with tooltip |
| `'italic'` | Formatting | Italic text (`<em>`) | Icon button with tooltip |
| `'underline'` | Formatting | Underlined text (`<u>`) | Icon button with tooltip |
| `'strikethrough'` | Formatting | Strikethrough text (`<del>`) | Icon button with tooltip |
| `'code'` | Formatting | Inline code (`<code>`) | Icon button with tooltip |
| `'codeBlock'` | Formatting | Code block with language selection (`<pre><code>`) | Icon button with tooltip + language dropdown |
| `'blockquote'` | Formatting | Blockquote (`<blockquote>`) | Icon button with tooltip |
| `'p'` / `'h1'`–`'h6'` | Block | Paragraph and Heading levels 1–6 | Compact dropdown button (replaces 7 individual buttons) |
| `'ul'` | List | Unordered list (`<ul>`) | Icon button with tooltip |
| `'ol'` | List | Ordered list (`<ol>`) | Icon button with tooltip |
| `'link'` | Media | Insert link (uses `onLinkInsert` callback or built-in dialog) | Icon button with tooltip |
| `'image'` | Media | Insert image (uses `onImageInsert` callback or built-in dialog) | Icon button with tooltip |
| `'undo'` | History | Undo last change | Icon button with tooltip |
| `'redo'` | History | Redo last undone change | Icon button with tooltip |
| `'clearFormat'` | Utility | Remove all formatting from selection | Icon button with tooltip |
| `'htmlView'` | Utility | View HTML source in a modal dialog (60% viewport width) | Icon button with tooltip |
| `'divider'` | UI | Visual separator in toolbar (not an action) | Subtle vertical line |

```tsx
// Use default toolbar with icon-based design and smart dropdowns
<HtmlEditor label="Content" />

// Minimal toolbar
<HtmlEditor toolbar={['bold', 'italic', 'link']} />

// Full toolbar: individual heading buttons are automatically consolidated into a dropdown
<HtmlEditor toolbar={[
  'bold', 'italic', 'underline', 'strikethrough',
  'divider',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p',  // Automatically becomes dropdown
  'divider',
  'ul', 'ol', 'blockquote',
  'divider',
  'code', 'codeBlock',
  'divider',
  'link', 'image',
  'divider',
  'undo', 'redo', 'clearFormat', 'htmlView'
]} />
```

**Default toolbar** includes all standard actions plus HTML source view:
- **Text formatting:** bold, italic, underline, strikethrough (icon buttons with tooltips)
- **Block formatting dropdown:** Paragraph, Heading 1–3 (single dropdown button)
- **Lists & blockquote:** unordered list, ordered list, blockquote (icon buttons)
- **Code:** inline code, code block with language selection (icon buttons)
- **Media:** link, image (icon buttons with built-in dialogs)
- **History & utilities:** undo, redo, clear formatting, HTML source view (icon buttons)

### Code Block Configuration

Configure supported programming languages for code blocks. When inserting or editing a code block, a **language-selection dropdown** automatically appears above the code block.

```ts
interface CodeBlockConfig {
  languages?: string[];        // Supported languages
  defaultLanguage?: string;    // Default language for new blocks
}

<HtmlEditor
  codeBlockConfig={{
    languages: ['javascript', 'python', 'html', 'css', 'json', 'bash'],
    defaultLanguage: 'javascript'
  }}
/>
```

**Language selection:**
- Language is stored in `data-language` attribute on `<code>` element
- When editing a code block, the dropdown shows the currently selected language
- Switching languages preserves code content, whitespace and indentation
- Consumers can apply syntax highlighting via CSS or JS post-processing

### Link Management

**Configure safe URL schemes:**

```ts
supportedLinkSchemes?: ('http' | 'https' | 'mailto' | 'tel' | 'relative' | 'anchor')[]

// Default: ['http', 'https', 'mailto', 'anchor', 'relative']

<HtmlEditor
  supportedLinkSchemes={['http', 'https', 'mailto', 'tel', 'relative', 'anchor']}
/>
```

**Dangerous schemes always rejected:** `javascript:`, `vbscript:`, `data:`, `blob:` are never allowed.

**Custom link dialog:**

```tsx
onLinkInsert?: (
  selection: { text: string; url?: string },
  callback: (result: LinkResult) => void
) => void

interface LinkResult {
  url: string;
  text: string;
  openInNewTab?: boolean;
}

<HtmlEditor
  onLinkInsert={(selection, callback) => {
    // Show your custom link dialog
    openLinkDialog({
      initialText: selection.text,
      initialUrl: selection.url,
      onConfirm: (url, text, openInNewTab) => {
        callback({ url, text, openInNewTab });
      },
    });
  }}
/>
```

If `onLinkInsert` is not provided, falls back to `prompt()`.

### Image & Media Integration

**Custom media picker integration:**

```tsx
onImageInsert?: (callback: (result: MediaPickerResult) => void) => void

interface MediaPickerResult {
  src: string;              // Image URL or data-uri
  alt?: string;             // Alternative text
  caption?: string;         // Figure caption
  width?: number;           // Image width
  height?: number;          // Image height
}

<HtmlEditor
  onImageInsert={(callback) => {
    // Show your custom media picker UI
    openMediaPicker((mediaItem) => {
      callback({
        src: mediaItem.url,
        alt: mediaItem.altText,
        caption: mediaItem.caption,
        width: mediaItem.width,
        height: mediaItem.height,
      });
    });
  }}
/>
```

**No hardcoded dependencies:** Editor works offline with data-uri images. Media picker integration is entirely consumer-controlled.

### Custom Toolbar Actions

Add application-specific toolbar buttons:

```tsx
interface CustomToolbarAction {
  id: string;
  label: string;
  title: string;              // Tooltip/aria-label
  icon?: React.ReactNode;     // Optional icon or use label
  onClick: (editor: HtmlEditorRef) => void;
  disabled?: (editorState: EditorState) => boolean;
  hidden?: (editorState: EditorState) => boolean;
}

interface HtmlEditorRef {
  focus: () => void;
  getValue: () => string;
  setValue: (html: string) => void;
  insertHtml: (html: string) => void;
  getSelection: () => Selection | null;
  getSelectedText: () => string;
  applyFormat: (command: string, value?: string) => void;
  clear: () => void;
}

<HtmlEditor
  customActions={[
    {
      id: 'insert-date',
      label: '📅',
      title: 'Insert Today\'s Date',
      onClick: (editor) => {
        const today = new Date().toLocaleDateString();
        editor.insertHtml(`<p>${today}</p>`);
      },
    },
    {
      id: 'word-count',
      label: '#',
      title: 'Word Count',
      onClick: (editor) => {
        const count = editor.getValue().split(/\s+/).length;
        alert(`${count} words`);
      },
    },
  ]}
/>
```

### Security & Sanitization

**Mandatory XSS protection:**

- Script tags (`<script>`, event handlers) always removed
- Dangerous URL schemes always rejected: `javascript:`, `vbscript:`, `data:`, `blob:`
- DOMPurify whitelist-based filtering
- Safe attributes only: `href`, `src`, `alt`, `title`, `width`, `height`, `data-*`
- Pasted content sanitized before insertion

**Supported safe HTML tags:**

`<p>`, `<br>`, `<strong>`, `<em>`, `<u>`, `<del>`, `<code>`, `<pre>`, `<a>`, `<ul>`, `<ol>`, `<li>`, `<blockquote>`, `<h1>`–`<h6>`, `<img>`, `<figure>`, `<figcaption>`

**Code blocks are always treated as plain text** — whitespace is preserved, content is never executed.

**Configurable sanitization (additional restrictions only):**

```tsx
import type { Config as DOMPurifyConfig } from 'dompurify';

<HtmlEditor
  sanitizationConfig={{
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href'],
    // Dangerous schemes and XSS vectors always blocked regardless of config
  }}
/>
```

### Accessibility

Full ARIA support:
- `aria-label` from `label` prop
- `aria-invalid` when error is present
- `aria-describedby` linking error/hint messages
- `aria-multiline="true"` for screen readers
- `aria-disabled` when disabled or read-only
- Full keyboard navigation

**Formatting toggle state:**
- Bold, Italic, Underline and Strikethrough buttons expose `aria-pressed="true"`/`"false"`; the `wx-htmleditor-toolbar-btn-active` class is driven by the same state.
- State reflects the caret position or selected text (pressed only when the whole selection has the format: `strong`/`b`, `em`/`i`, `u`, `del`/`s`/`strike`, or equivalent inline styles).
- It updates on `selectionchange`, key/mouse events in the editor and after formatting commands. Selections outside the editor are ignored, so each editor instance tracks its own state. The listener is removed on unmount.
- Ordinary action buttons (lists, code, link, image, undo/redo, clear formatting, HTML view) have no `aria-pressed`.

**Link and Image dialogs:**
- `role="dialog"`, `aria-modal="true"`, named by the dialog title ("Insert Link"/"Edit Link", "Insert Image"/"Edit Image").
- All inputs have associated labels (URL, Link Text, Open in new tab; Image URL, Alt Text, Caption). Ids are unique per dialog instance, so multiple editors never share ids.
- Initial focus goes to the URL field; Tab / Shift+Tab are trapped inside the dialog and skip hidden/disabled controls (e.g. the hidden "Remove Link" button when inserting).
- Escape, Cancel, backdrop click, Remove Link and successful Insert/Update close the dialog exactly once and return focus to the toolbar button that opened it.
- Validation errors ("URL is required", "URL scheme not supported", "Image URL is required") use `role="alert"`; the field gets `aria-invalid="true"` and `aria-describedby` until the user edits it.
- `onLinkInsert` / `onImageInsert` still receive a callback that pre-fills the built-in dialog.
- If the editor unmounts while a dialog is open, the dialog and its listeners are removed.

**All toolbar text is translatable** via `@waysnx/ui-i18n`. Translation keys:
- `htmlEditor.bold`, `htmlEditor.boldTitle`
- `htmlEditor.italic`, `htmlEditor.italicTitle`
- `htmlEditor.underline`, `htmlEditor.underlineTitle`
- ... (50+ keys for all actions and dialogs)

### Examples

**With validation:**

```tsx
const [html, setHtml] = useState('');
const [error, setError] = useState('');

<HtmlEditor
  label="Article"
  value={html}
  onChange={(v) => {
    setHtml(v);
    setError(!v || v === '<p><br></p>' ? 'Content required' : '');
  }}
  error={error}
  hint="Minimum 10 characters"
/>
```

**Read-only published content:**

```tsx
<HtmlEditor
  label="Published Article"
  value={publishedHTML}
  readOnly={true}
  toolbar={[]}
/>
```

**Interactive with preview:**

```tsx
const [html, setHtml] = useState('<p>Content</p>');

<div style={{ display: 'flex', gap: '20px' }}>
  <div style={{ flex: 1 }}>
    <HtmlEditor value={html} onChange={setHtml} label="Editor" />
  </div>
  <div style={{ flex: 1, border: '1px solid #ddd', padding: '12px' }}>
    <div dangerouslySetInnerHTML={{ __html: html }} />
  </div>
</div>
```

---

## Theming

Override `--wx-*` CSS variables:
```css
:root {
  --wx-color-primary: #2563eb;
  --wx-color-primary-hover: #1d4ed8;
  --wx-font-family: 'Poppins', sans-serif;
  --wx-radius-md: 12px;
  --wx-input-height: 44px;
}
```

---

## Accessibility Font Scaling

All `--wx-font-size-*` tokens use `calc(Xpx * var(--wx-accessibility-font-scale, 1))`. When `@waysnx/ui-accessibility` changes text size, all components scale automatically — no per-component overrides needed.

---

## Component Notes

- **Button** — `display: inline-flex` with `align-items: center; gap: 6px`. Icon+text children align properly without extra wrappers.
- **Input** — Has `width: 100%` by default. Won't overflow grid/flex parent containers.
- **Radio** — Uses `<fieldset>` internally but resets browser border/padding to `none`. No unwanted box styling. Pass `error` prop to show a red border around the group and an error text below.
- **Checkbox** — In group mode uses `<fieldset>`. Pass `error` prop to show a red border around the group and an error text below.
- **Select** — All three render modes (single, searchable single, multi) support the `error` prop — adds `wx-select-error` class for red border and renders `wx-select-error-text` below the trigger.

## Tree

Use unique string or numeric IDs within a tree. Numeric `1` and string `"1"` are distinct. Nodes require `value` and `name`. Optional fields include `options` for children, `checked`, `disabled`, `selectable`, `icon` and `hasChildren`. Events preserve extra node data.

| selectionMode | Interaction | onValueChange |
|---|---|---|
| `checkbox` (default) | Check branches or leaves. Mixed parents indicate partial selection. | Array including fully checked parents by default |
| `single` | Highlight one row at a time | One ID |
| `multiple` | Toggle rows independently without modifier keys | Array of IDs |
| `none` | Browse and activate rows without selecting | No selection event |

### Example with icons and actions

```tsx
import { Tree, type TreeNode } from '@waysnx/ui-core';

const departments: TreeNode[] = [{
  value: 10, name: 'Finance', icon: <span>F</span>,
  options: [{ value: 11, name: 'Payroll', icon: <span>P</span> }],
}];

export function DepartmentTree() {
  return (
    <Tree
      label="Departments"
      data={departments}
      selectionMode="single"
      showIcons
      searchable
      maxHeight={300}
      actions={[
        { name: 'add', label: 'Add', icon: <span>+</span> },
        { name: 'edit', label: 'Edit' },
        { name: 'delete', label: 'Delete', variant: 'destructive', hidden: node => node.value === 10 },
      ]}
      onNodeClick={({ node, path }) => console.log(node.name, path)}
      onAction={({ action, node }) => console.log(action, node.value)}
      onExpandChange={(keys, event) => console.log(keys, event?.expanded)}
      onValueChange={value => console.log(value)}
      onChange={nodes => console.log(nodes)}
    />
  );
}
```

Use React elements such as SVGs for individual node and action icons. Plain strings render as text. `showIcons` controls node icons only. Actions without icons display their labels. Action variants are `primary`, `secondary`, `ghost` and `destructive`. Use `hidden(node)` or `disabled(node)` for conditional availability. The application owns confirmation, persistence and data replacement.

### Events and state

Clicking Payroll emits `onNodeClick` with the original node, its Finance parent, `level: 1`, `path: [10, 11]`, `isLeaf: true` and `expanded: false`. Roots have level zero and a null parent. Clicking Edit emits `onAction` with the same context and `action: 'edit'`. It does not select or expand the row. Use `onValueChange` for the new selection and `onChange` for the updated hierarchy.

- Set `cascadeSelection={false}` for independent checks. Use `selectableOnlyLeaves` to prevent branch selection or `returnOnlyLeaves` to allow parent bulk checking while returning only leaf IDs.
- For controlled selection, update `value` when `onValueChange` fires. Use `null` or `[]` to clear it. Without `value`, initial selection comes from `defaultValue` or node checks. Replace `data` immutably and use controlled selection to retain choices across replacements.
- Use `expandedKeys` with `onExpandChange` for controlled expansion. Bulk expansion sends only the keys. Searching filters loaded names and temporarily opens matching paths. Clearing search restores expansion and retains selections.
- For lazy loading, set `hasChildren: true`, omit `options` or use `options: []` and supply `loadChildren(node)` returning a promise of nodes. Failed loads offer retry. Keep the data reference stable while loading. Replacing the data clears the child cache.
- With controlled `returnOnlyLeaves`, keep `selectionResetKey` (optional string or number) stable during normal updates. To reset, set `value` to the desired IDs and change the key in the same render, for example `setIds([]); setResetKey(k => k + 1);`. An empty array alone can also mean a checked branch is still loading. Changing the key cancels pending checks while preserving expansion and cached children. It has no effect on uncontrolled Trees.
- Without `maxHeight`, the tree grows with visible rows. Set `maxHeight={300}` or `maxHeight="50vh"` to scroll only the list. Search and expansion controls stay above it.
- Arrow keys navigate, Home and End jump, Space toggles selection and Enter activates. Tab reaches actions and Escape closes their menu. Read-only trees allow browsing. Disabled trees block editing and navigation controls.

### Theme

The wrapper follows the system color scheme. Use an ancestor with `data-theme="light"` or `data-theme="dark"` to choose explicitly. Override CSS variables on a wrapper class. Shared `--wx-color-primary` controls the checkbox accent, focus and selection tint. `--wx-tree-indent` controls nesting indentation.

| Dark theme variable | Default | Applies to |
|---|---|---|
| `--wx-tree-text-dark` | `#e2e8f0` | Heading, labels and inherited icon color |
| `--wx-tree-surface-dark` | `#172033` | Tree background |
| `--wx-tree-hover-dark` | `#334155` | Row and button hover |
| `--wx-tree-border-dark` | `#64748b` | Connectors, search border and action menu |
| `--wx-tree-input-dark` | `#1e293b` | Search input |
| `--wx-tree-muted-dark` | `#cbd5e1` | Search placeholder |
| `--wx-tree-destructive-dark` | `#fca5a5` | Destructive action text and icons |
# HtmlEditor paste safety

Browser formatting tags are normalized before sanitization. Plain-text paste
is escaped. Pasted links are checked against `supportedLinkSchemes` and
new-tab links receive `noopener noreferrer`.
# Speech input and file lifecycle

- `SpeechToTextTextarea` supports `speechLanguage` (default `en-US`).
- The microphone is shown only when speech recognition is available.
- `FileUpload` owns and releases preview object URLs. Binary read failures
  are reported through `onError`.

Autocomplete emits the label on selection by default. Set `selectValueOnSelect` to emit the option value on selection. Typed input still emits text.
