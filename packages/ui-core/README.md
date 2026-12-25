# @waysnx/ui-core

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide with exact exports, props, and examples. **Important:** Do NOT build forms from these primitives — use `DynamicForm` from `@waysnx/ui-form-builder` instead.

Core UI components from WaysNX — inputs, buttons, date pickers, form controls, and an enterprise-ready rich text editor.

## Installation

```bash
npm install @waysnx/ui-core
```

Requires `react` and `react-dom` (>=18) as peer dependencies, plus `react-datepicker` (^8) for the date/time components.

If your bundler does not import package CSS automatically, include the stylesheet:

```ts
import "@waysnx/ui-core/dist/index.css";
```

## Overview

`@waysnx/ui-core` provides the foundational, reusable controls that the rest of the WaysNX UI Kit builds on. It covers text and number inputs, selection controls, date/time pickers, form primitives, and a comprehensive rich text editor with security-focused sanitization and extensibility. Install it directly when you only need core controls, or consume it transitively through `@waysnx/ui-kit`.

## Date and time pickers

When the first `DatePicker`, `DateRangePicker`, `DateTimePicker`, or `TimePicker` renders, UI Core loads the `react-datepicker` JavaScript on demand. All four pickers share the same request and reuse the loaded module. A `DynamicForm` without picker fields does not trigger this request. No custom bundler plugin is needed.

## Representative exports

A representative selection of the components and utilities exported from this package:

- Inputs & text: `Input`, `Textarea`, `Currency`, **`HtmlEditor`** (rich text editor with formatting, media support, and XSS protection), `HtmlContent`, `SpeechToTextTextarea`
- Selection: `Checkbox`, `Radio`, `Switch`, `Select`, `Autocomplete`, `Slider`, `Tree`
- Date & time: `DatePicker`, `DateRangePicker`, `DateTimePicker`, `TimePicker`
- Actions & display: `Button`, `Link`, `Image`, `IFrame`, `FileUpload`, `Hidden`, `ErrorMessage`
- Utilities & hooks: `useDebounce`, validation helpers

See the documentation site for the complete, authoritative export and prop reference.

## Rich Text Editor (HtmlEditor)

The `HtmlEditor` component is an enterprise-ready rich text editor with a modern **compact icon-based toolbar**.

### Features

- **Icon-Based Toolbar:** Modern UI with compact icon buttons and smart dropdowns
  - Text formatting: bold, italic, underline, strikethrough
  - Block formatting: single dropdown for paragraph and heading levels 1–6
  - Lists, blockquotes, links, undo/redo
  - Tooltips for all actions—no text clutter
  
- **Formatting:** 15+ formatting actions including bold, italic, underline, strikethrough, inline code, code blocks, blockquotes, 6 heading levels, ordered/unordered lists, paragraph text

- **Code Language Selection:** Dropdown for selecting code block language

- **Media:** Image insertion with custom media picker integration

- **Links:** Link management with configurable URL policies and security validation

- **Code Blocks:** Language selection dropdown and whitespace preservation

- **Extensibility:** Custom toolbar actions and integration points

- **Security:** Mandatory XSS protection via DOMPurify sanitization, safe link opening with `noopener` and `noreferrer`

- **Accessibility:** Full ARIA support, keyboard navigation, tooltips, screen reader optimization
  - Bold / Italic / Underline / Strikethrough buttons expose `aria-pressed`, kept in sync with the caret or selection (including `selectionchange`) and with the active button styling
  - Link and Image dialogs are modal dialogs (`role="dialog"`, `aria-modal="true"`, titled) with labelled inputs, initial focus in the URL field, a Tab / Shift+Tab focus trap, Escape and backdrop dismissal, announced validation errors, and focus returned to the toolbar button that opened them

### Basic Usage

```tsx
import { HtmlEditor } from "@waysnx/ui-core";
import { useState } from "react";

export function ArticleEditor() {
  const [html, setHtml] = useState("");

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

By default, HtmlEditor includes an icon-based toolbar with 16+ formatting actions: text formatting (bold, italic, underline, strikethrough), a block format dropdown (Paragraph, Heading 1–3), lists, blockquotes, inline and block code, links, images, undo/redo, and HTML source view. All toolbar buttons have tooltips. The editor has a fixed default height of 300px with vertical scrolling. You can customize the toolbar by passing a `toolbar` prop or adjust the height using the `height` prop.

### Image Integration

Provide a custom media picker:

```tsx
<HtmlEditor
  label="Content"
  onImageInsert={(callback) => {
    // Show your custom media picker UI
    openMediaPicker((result) => {
      callback({
        src: result.url,
        alt: result.altText,
        caption: result.caption,
        width: result.width,
        height: result.height,
      });
    });
  }}
/>
```

### Link Management

Configure supported URL schemes:

```tsx
<HtmlEditor
  label="Content"
  supportedLinkSchemes={['http', 'https', 'mailto', 'anchor', 'relative']}
  onLinkInsert={(selection, callback) => {
    // Show custom link dialog or use default prompt
    callback({
      url: "https://example.com",
      text: selection.text || "link",
      openInNewTab: true,
    });
  }}
/>
```

## Usage

```tsx
import { Button } from "@waysnx/ui-core";

export function Example() {
  return <Button variant="primary">Save</Button>;
}
```

## Selection value contracts

Standalone `Select` and standalone MultiSelect emit string values, even when `SelectOption.value` is numeric. Schema-driven form fields opt into typed values with `preserveValueType`:

```tsx
<Select
  preserveValueType
  options={[{ label: "One", value: 1 }]}
  value={1}
  onChange={(value) => console.log(value)}
/>
```

Use `placeholder` to replace the default translated placeholder. Disabled Select controls cannot open or change their selection. A Checkbox with `groupLabel` renders Checkbox Group mode even while options are loading or empty; omit `groupLabel` for a standalone boolean Checkbox.

## Documentation

Full component and API reference: https://uikit.waysnx.tech
