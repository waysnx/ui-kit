# HtmlEditor

Enable users to create, format, and edit rich HTML content with a comprehensive, extensible toolbar and security-focused architecture.

## Purpose

Provide an enterprise-ready rich text editor supporting 16+ standard formatting capabilities, built-in dialogs for links and images, code block language selection, HTML source viewing, mandatory XSS protection through DOMPurify sanitization, and extension points for custom actions and media pickers. Designed for website authoring, documentation, content management, and enterprise applications.

## Installation

```bash
npm install @waysnx/ui-core
```

## Import

```typescript
import { HtmlEditor, type HtmlEditorProps, type HtmlEditorRef } from '@waysnx/ui-core';
```

## Default Capabilities

The HtmlEditor includes **16+ standard formatting actions** in its default toolbar, available immediately without custom configuration:

### Text Formatting
- **Bold** – Apply bold weight to selected text
- **Italic** – Apply italic style to selected text
- **Underline** – Apply underline decoration
- **Strikethrough** – Apply strikethrough decoration

### Block Formatting
- **Paragraph** – Convert to paragraph (`<p>`)
- **Heading 1–3** – Convert to H1–H3 heading levels (all 6 levels available via toolbar customization)
- **Blockquote** – Wrap content in blockquote (`<blockquote>`)

All block formats are accessed through a single **block-format dropdown** that reflects the current cursor position.

### Lists
- **Unordered List** – Create bullet list (`<ul>`)
- **Ordered List** – Create numbered list (`<ol>`)

### Code
- **Inline Code** – Apply inline code formatting (`<code>`)
- **Code Block** – Insert code block with language selection dialog

### Media & Navigation
- **Link** – Insert or edit links with built-in URL dialog, validation, and "open in new tab" option
- **Image** – Insert images with built-in dialog for source, alt text, caption, width, and height

### Utilities
- **Undo** – Revert last action
- **Redo** – Reapply last undone action
- **Clear Formatting** – Remove formatting from selection
- **HTML Source View** – View editor HTML content in a read-only modal dialog

## Basic Usage

### Minimal Example

```typescript
import { useState } from 'react';
import { HtmlEditor } from '@waysnx/ui-core';

export function ArticleEditor() {
  const [html, setHtml] = useState('');

  return (
    <HtmlEditor
      label="Article Content"
      value={html}
      onChange={setHtml}
      placeholder="Start writing..."
    />
  );
}
```

This renders the editor with the complete default toolbar including all 16+ formatting actions. The editor has a fixed default height of 300px with vertical scrolling. Content scrolls inside the editor while the toolbar remains visible and stationary.

### With Initial Content

```typescript
export function ArticleEditor() {
  const [html, setHtml] = useState(
    '<h1>Welcome</h1><p>Start editing your content here...</p>'
  );

  return (
    <HtmlEditor
      label="Article Content"
      value={html}
      onChange={setHtml}
    />
  );
}
```

### With Validation

```typescript
export function ValidatedEditor() {
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');

  const handleChange = (value: string) => {
    setHtml(value);
    // Validate content
    if (!value || value === '<p><br></p>') {
      setError('Content is required');
    } else {
      setError('');
    }
  };

  return (
    <HtmlEditor
      label="Article Content"
      value={html}
      onChange={handleChange}
      error={error}
      hint="Enter at least some content"
    />
  );
}
```

## Props

| Prop | Type | Default | Required | Description |
|------|------|---------|----------|-------------|
| `label` | `string` | — | No | Accessible label for the editor |
| `value` | `string` | `''` | No | HTML content (controlled component) |
| `onChange` | `(value: string) => void` | — | No | Called when content changes (sanitized) |
| `placeholder` | `string` | `'Start typing...'` | No | Placeholder text when empty |
| `hint` | `string` | — | No | Helper text below the editor |
| `error` | `string` | — | No | Error message (displays red border) |
| `disabled` | `boolean` | `false` | No | Disable all editing |
| `readOnly` | `boolean` | `false` | No | Allow viewing but not editing |
| `height` | `number` | `300` | No | Fixed editor height in pixels with vertical scrolling. Content scrolls inside the editor when it exceeds this height. Toolbar remains stationary. |
| `minHeight` | `number` | `150` | No | ⚠️ **Deprecated** — use `height` instead. Preserved for backward compatibility but not applied by default. |
| `toolbar` | `ToolbarGroup[]` | See [Default Toolbar](#default-toolbar) | No | Custom toolbar configuration |
| `customActions` | `CustomToolbarAction[]` | `[]` | No | Custom toolbar actions |
| `codeBlockConfig` | `CodeBlockConfig` | `{ languages: ['javascript', 'python', 'html', 'css', 'json', 'bash'] }` | No | Available languages for code blocks and default language |
| `supportedLinkSchemes` | `('http' \| 'https' \| 'mailto' \| 'tel' \| 'relative' \| 'anchor')[]` | `['http', 'https', 'mailto', 'anchor', 'relative']` | No | URL schemes allowed in links |
| `onImageInsert` | `(callback: (result: MediaPickerResult) => void) => void` | — | No | Optional callback for custom image selection (defaults to built-in dialog) |
| `onLinkInsert` | `(selection: { text: string; url?: string }, callback: (result: LinkResult) => void) => void` | — | No | Optional callback for custom link workflows (defaults to built-in dialog) |
| `sanitizationConfig` | `DOMPurifyConfig` | Built-in whitelist | No | Custom DOMPurify sanitization configuration |
| `id` | `string` | Auto-generated | No | HTML id attribute |
| `className` | `string` | — | No | Additional CSS classes |
| `ariaLabel` | `string` | — | No | Accessible aria-label |
| `ariaDescribedBy` | `string` | — | No | Connects to external description element |
| `testId` | `string` | — | No | Data attribute for testing |

## Default Toolbar

The default toolbar includes all 16+ standard actions organized with visual separators:

```typescript
[
  'bold', 'italic', 'underline', 'strikethrough',
  'divider',
  'h1', 'h2', 'h3', 'p',  // ← Rendered as single block-format dropdown
  'divider',
  'ul', 'ol', 'blockquote',
  'divider',
  'code', 'codeBlock',
  'divider',
  'link', 'image',
  'divider',
  'undo', 'redo', 'clearFormat', 'htmlView'
]
```

**Block Format Dropdown:**
- Automatically reflects the current block format under the cursor
- Updates when cursor moves via click or keyboard
- Preserves text selection when changing formats
- Supports keyboard navigation (ArrowDown to open, Enter to select)

## Built-in Dialogs

### Link Dialog

Opens automatically when "Link" button is clicked or `Ctrl+K` is used.

**Features:**
- URL input with live validation
- Link text editor (pre-filled with selected text)
- "Open in new tab" checkbox
- Security: Validates against dangerous URL schemes (javascript:, vbscript:, data:, blob:)
- Supported schemes: http, https, mailto, tel, relative URLs, anchor links
- Safe link opening: Adds `rel="noopener noreferrer"` when opening in new tab

**Dialog automatically shows**, no configuration needed. Optional `onLinkInsert` callback can extend behavior:

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  onLinkInsert={(selection, callback) => {
    // Custom link picker or validation
    callback({
      url: 'https://example.com',
      text: selection.text || 'link',
      openInNewTab: false,
    });
  }}
/>
```

### Image Dialog

Opens automatically when "Image" button is clicked.

**Features:**
- Image URL input
- Live image preview
- Alt text field (accessibility requirement)
- Caption field (optional, creates `<figure>` with `<figcaption>`)
- Responsive dialog (90% width on mobile, up to 600px)

**Dialog automatically shows**, no configuration needed. Optional `onImageInsert` callback can extend behavior:

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  onImageInsert={(callback) => {
    // Custom image picker
    callback({
      src: 'https://example.com/image.jpg',
      alt: 'Image description',
      caption: 'Optional caption',
    });
  }}
/>
```

### Code Language Selection

Opens automatically when "Code Block" button is clicked.

**Features:**
- Language selection dropdown
- Default language: javascript
- Configurable languages via `codeBlockConfig`
- Language stored as `data-language` attribute on `<code>` element

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  codeBlockConfig={{
    languages: ['javascript', 'python', 'typescript', 'html', 'css', 'json', 'bash', 'rust'],
    defaultLanguage: 'javascript',
  }}
/>
```

### HTML Source View

Opens automatically when "HTML View" button is clicked.

**Features:**
- Read-only modal dialog displaying the editor's current HTML content
- Modal width: 60% of viewport (responsive on smaller screens)
- Dark-themed code display with monospace font
- Close button to dismiss the modal
- Background overlay prevents interaction with editor while open

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  toolbar={['bold', 'italic', 'htmlView']}  // Include 'htmlView' action
/>
```

The HTML View button is included by default in the standard toolbar.

## Height Configuration

The editor has a **fixed height of 300px by default**, with content scrolling vertically inside when it exceeds the available space.

**Configure custom heights:**

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  height={400}  // Custom height in pixels
/>
```

**Behavior:**
- Content scrolls vertically inside the editable area
- Toolbar remains visible and stationary at the top
- Editor never grows beyond the configured height
- The entire editor container does not scroll—only the content area

**Deprecated prop:**
- `minHeight` is preserved for backward compatibility but not applied by default. Use `height` instead.

## Custom Toolbar Configuration

Replace the default toolbar with a custom selection:

```typescript
<HtmlEditor
  label="Simple Editor"
  value={html}
  onChange={setHtml}
  toolbar={['bold', 'italic', 'link', 'divider', 'undo', 'redo']}
/>
```

**Available actions:**
`'bold'`, `'italic'`, `'underline'`, `'strikethrough'`, `'code'`, `'codeBlock'`, `'blockquote'`, `'p'`, `'h1'`, `'h2'`, `'h3'`, `'h4'`, `'h5'`, `'h6'`, `'ul'`, `'ol'`, `'link'`, `'image'`, `'undo'`, `'redo'`, `'clearFormat'`, `'htmlView'`

**Use `'divider'`** to add visual spacing between groups.

**Block formats can be mixed** (e.g., `'h1'`, `'h2'`, `'p'`) or omitted entirely for minimal editors.

## Custom Toolbar Actions

Add custom buttons to the toolbar:

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  customActions={[
    {
      id: 'insert-time',
      label: '🕐',
      title: 'Insert current time',
      onClick: (editor) => {
        const time = new Date().toLocaleTimeString();
        editor.insertHtml(`<p>${time}</p>`);
      },
    },
  ]}
/>
```

**CustomToolbarAction interface:**
```typescript
interface CustomToolbarAction {
  id: string;
  label: string;
  title: string;
  icon?: React.ReactNode;
  onClick: (editor: HtmlEditorRef) => void | Promise<void>;
  disabled?: (editorState: EditorState) => boolean;
  hidden?: (editorState: EditorState) => boolean;
}
```

**Available on `HtmlEditorRef`:**
- `focus()` – Focus the editor
- `getValue()` – Get current HTML
- `setValue(html)` – Set HTML (sanitized)
- `insertHtml(html)` – Insert HTML at cursor (sanitized)
- `getSelection()` – Get current Selection object
- `getSelectedText()` – Get selected text as plain text
- `applyFormat(command, value)` – Apply a document.execCommand
- `clear()` – Clear all content

## URL Schemes & Validation

**Supported by default:** `http`, `https`, `mailto`, `anchor` (hash links)

**Customize supported schemes:**

```typescript
<HtmlEditor
  label="Content"
  value={html}
  onChange={setHtml}
  supportedLinkSchemes={['http', 'https', 'mailto', 'tel', 'relative']}
/>
```

**Dangerous schemes are always blocked:**
- `javascript:` (XSS prevention)
- `vbscript:` (legacy XSS)
- `data:` (data URIs)
- `blob:` (blob URLs)

Invalid URLs show a warning and are not inserted.

## Security & Sanitization

### HTML Sanitization

All HTML is sanitized through **DOMPurify** with a strict whitelist:

**Allowed tags:** `p`, `br`, `strong`, `em`, `u`, `del`, `code`, `pre`, `a`, `ul`, `ol`, `li`, `blockquote`, `h1`–`h6`, `img`, `figure`, `figcaption`

**Allowed attributes:** `href`, `title`, `alt`, `src`, `width`, `height`, `data-language`, `data-*`

**Sanitization is applied to:**
- Incoming `value` prop
- Pasted content
- Programmatic HTML insertions
- Custom action HTML

### Paste Handling

Pasted HTML is sanitized automatically. Pasted plain text is converted to safe paragraphs:

```
Pasted text with
line breaks
```

Becomes:

```html
<p>Pasted text with</p>
<p>line breaks</p>
```

### Safe Link Opening

Links with `target="_blank"` automatically get `rel="noopener noreferrer"` for security.

## Disabled & Read-Only States

### Disabled

Prevents all editing and interaction:

```typescript
<HtmlEditor
  label="Content"
  value={html}
  disabled={true}
/>
```

Toolbar buttons are disabled (grayed out), editor is not focusable.

### Read-Only

Allows viewing but not editing:

```typescript
<HtmlEditor
  label="Published Article"
  value={html}
  readOnly={true}
/>
```

Editor displays formatted content, toolbar is disabled, selection is viewable.

## Accessibility

**WCAG 2.1 AA** compliant.

**Features:**
- Proper `aria-label` and `aria-describedby` support
- Toolbar buttons have accessible titles and labels
- Block format dropdown uses ARIA `role="listbox"` and `role="option"`
- Error messages connected via `aria-invalid` and `aria-describedby`
- Semantic HTML structure
- Keyboard navigation supported

**Keyboard shortcuts:**
- Toolbar: Tab to navigate, Enter to activate
- Block format dropdown: ArrowDown to open, ArrowDown to navigate, Enter to select, Escape to close
- Editor: Standard browser text editing shortcuts (Ctrl+B, Ctrl+I, Ctrl+Z, etc.)

## Design Tokens

### Colors

| Token | Usage | Fallback |
|-------|-------|----------|
| `--wx-color-text` | Toolbar button text, labels | `#333` |
| `--wx-color-border` | Borders, dividers | `#e5e7eb` |
| `--wx-color-surface` | Button backgrounds | `#fff` |
| `--wx-color-surface-hover` | Hover states | `#f3f4f6` |
| `--wx-color-surface-alt` | Toolbar background | Auto |
| `--wx-color-primary` | Focus, active states | `#f19924` |
| `--wx-color-muted` | Disabled state, placeholders | `#f9fafb` |
| `--wx-color-error` | Error border and text | Red |

Dialogs (link, image, code language) use `--wx-color-*` tokens for theming consistency.

### Shadows

| Token | Usage |
|-------|-------|
| `--wx-shadow-focus` | Focused editor border |

## Examples

### Blog Post Editor

```typescript
import { useState } from 'react';
import { HtmlEditor } from '@waysnx/ui-core';

export function BlogEditor() {
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');

  const validateContent = (value: string) => {
    if (!value || value === '<p><br></p>') {
      setError('Post content is required');
      return false;
    }
    setError('');
    return true;
  };

  const handlePublish = () => {
    if (validateContent(html)) {
      // Send to API
      console.log('Publishing:', html);
    }
  };

  return (
    <div>
      <HtmlEditor
        label="Post Content"
        value={html}
        onChange={setHtml}
        placeholder="Write your post here..."
        hint="Use the toolbar for formatting, or paste content"
        error={error}
      />
      <button onClick={handlePublish}>Publish</button>
    </div>
  );
}
```

### Documentation Editor with Code Highlighting

```typescript
export function DocEditor() {
  const [html, setHtml] = useState('');

  return (
    <HtmlEditor
      label="Documentation"
      value={html}
      onChange={setHtml}
      codeBlockConfig={{
        languages: ['javascript', 'typescript', 'python', 'html', 'css', 'bash'],
        defaultLanguage: 'javascript',
      }}
      hint="Create well-formatted technical documentation with code examples"
    />
  );
}
```

### Minimal Email Composer

```typescript
export function EmailComposer() {
  const [html, setHtml] = useState('');

  return (
    <HtmlEditor
      label="Message"
      value={html}
      onChange={setHtml}
      toolbar={['bold', 'italic', 'link', 'divider', 'undo', 'redo']}
      minHeight={200}
    />
  );
}
```

### Rich Article Editor with Custom Actions

```typescript
export function ArticleEditor() {
  const [html, setHtml] = useState('');
  const editorRef = useRef<HtmlEditorRef>(null);

  return (
    <HtmlEditor
      ref={editorRef}
      label="Article"
      value={html}
      onChange={setHtml}
      customActions={[
        {
          id: 'insert-divider',
          label: '───',
          title: 'Insert horizontal rule',
          onClick: (editor) => {
            editor.insertHtml('<hr />');
          },
        },
        {
          id: 'insert-quote',
          label: '❝',
          title: 'Insert block quote',
          onClick: (editor) => {
            editor.insertHtml('<blockquote><p>Quote text here</p></blockquote>');
          },
        },
      ]}
    />
  );
}
```

## Storybook

[View Interactive Storybook](https://uikit.waysnx.tech/?path=/docs/components-htmleditor)

**Key stories:**
- **Default** – Complete default toolbar with all formatting actions and HTML source view
- **WithInitialContent** – Pre-populated editor demonstrating content loading
- **CustomToolbar** – Custom toolbar configuration example
- **HeadingsAndFormatting** – Block format demonstration including code blocks and formatting utilities
- **LinksAndImages** – Link and image dialog showcase
- **ReadOnlyMode** – View-only content display
- **DisabledState** – Disabled editor appearance and behavior
- **WithValidation** – Error handling and validation examples
- **CustomToolbarActions** – Custom action implementation
- **SecurityDemo** – XSS prevention and HTML sanitization

## Browser Support

Requires modern browsers supporting:
- `contenteditable` attribute
- ES2020+ features
- CSS custom properties

**Tested on:**
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Common Patterns

### Controlled Component

```typescript
const [html, setHtml] = useState('<h1>Title</h1>');
<HtmlEditor value={html} onChange={setHtml} label="Content" />;
```

### Ref-based Access

```typescript
const editorRef = useRef<HtmlEditorRef>(null);

const handleInsertCode = () => {
  editorRef.current?.insertHtml('<code>const x = 42;</code>');
};

<HtmlEditor ref={editorRef} label="Content" value={html} onChange={setHtml} />;
```

### Integration with Forms

```typescript
import { useForm } from 'react-hook-form';

const { register, watch, setValue } = useForm({
  defaultValues: { content: '' },
});

const content = watch('content');

<HtmlEditor
  label="Content"
  value={content}
  onChange={(value) => setValue('content', value)}
/>;
```

## Performance Considerations

- Sanitization is applied on every change – for large documents with frequent edits, consider debouncing `onChange`
- Block format detection runs on every cursor movement – negligible impact for typical documents
- Dialogs are created/destroyed on demand – no persistent DOM overhead

## Limitations

- **No real-time collaboration** – Document conflicts are not handled
- **No advanced CSS** – Only basic styling; custom CSS classes are stripped by sanitization
- **No table support** – Tables are not in the allowed HTML tags
- **No inline styles** – Style attributes are not allowed for security
- **No media embeds** – iframe and embed tags not allowed
- **Limited undo/redo** – Browser's native undo stack (varies by implementation)

## Related Components

- **Textarea** – For plain text editing
- **Input** – For single-line text
- **HtmlContent** – For displaying sanitized HTML without editing
- **Modal** – For dialog-based editing workflows

---

**Library:** `@waysnx/ui-core`
**Category:** `components`
**Version:** `1.0.0+`

## AI & Integration Notes

**Keywords:** htmleditor, richtext, editor, formatting, links, images, code, sanitization, accessibility

**Semantic Category:** content-editing

This component is indexed for AI agents, RAG pipelines, and documentation search. The documentation reflects the current implementation with all 15 default formatting actions, built-in dialogs, and security features.

