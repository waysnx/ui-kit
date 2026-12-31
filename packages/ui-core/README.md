# @waysnx/ui-core

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide with exact exports, props, and examples. **Important:** Do NOT build forms from these primitives — use `DynamicForm` from `@waysnx/ui-form-builder` instead.

Core UI components from WaysNX — inputs, buttons, date pickers, form controls, and an enterprise-ready rich text editor.

## Installation

```bash
npm install @waysnx/ui-core @waysnx/ui-i18n@^1.1.0
```

Requires `react` and `react-dom` (>=18) as peer dependencies, plus `react-datepicker` (^8) for the date/time components.

Import the core stylesheet once in your application entry point. It includes the calendar styles for all four date and time pickers. Node.js can load the JavaScript entry points without a CSS loader.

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

### Shared theme

Import `@waysnx/ui-core/dist/styles/index.css` and set `data-theme` on the
document element or a container to `light`, `dark`, or `system`. With no
attribute, the document follows the system color preference. System mode
updates automatically when the operating system preference changes.

```tsx
<main data-theme="system">
  <Button>Save</Button>
</main>
```

Override `--wx-color-*` variables on the same container to customize the
palette. Use `--wx-color-control-border`, `--wx-color-focus` and
`--wx-color-link` for control boundaries, focus indicators and link text.
Navigation's existing component-specific theme variables remain available.

# Lazy editor and phone masks

`HtmlEditor` keeps its existing props and loads its implementation on demand in ESM builds. It shows a loading state and offers a retry if loading fails. With CommonJS, the implementation remains in the package bundle and is initialized on demand. Include the package stylesheet as usual. Server rendering may show the loading state until the editor is available.

Telephone inputs with a string `mask` load the masking library on demand. The input is read-only while the mask loads.
# HtmlEditor paste and formatting

Browser formatting tags are normalized to `strong`, `em`, `del` and paragraph
tags before sanitization. Plain-text paste is escaped and retains line breaks.
Pasted links follow `supportedLinkSchemes`, and links opening a new tab receive
`noopener noreferrer`.
# Speech input and file previews

SpeechToTextTextarea shows its microphone control when the browser supports
speech recognition. Set `speechLanguage` to a BCP 47 language tag such as
`en-US`. Recognition stops on unmount or when the field becomes read-only
or disabled.

FileUpload releases preview object URLs when files change, previews are
disabled, or the component unmounts. Binary conversion errors are reported
through `onError`.

Autocomplete emits the label on selection by default. Set `selectValueOnSelect` to emit the option value on selection. Typed input still emits text.
