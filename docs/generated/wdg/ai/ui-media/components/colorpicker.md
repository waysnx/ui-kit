# ColorPicker

Enable selection and input of colors with inline or modal display modes.

## Purpose

Enable selection and input of colors with support for both modal (default) and inline display modes via the `inline` prop.

## Installation

```bash
npm install @waysnx/ui-media
```

## Import

```typescript
import { ColorPicker } from '@waysnx/ui-media';
```

## Modes

**Modal Mode** (`inline={false}`, default): Hidden initially, opens when user clicks the color input, closes on color selection, pressing Escape, or clicking outside.

**Inline Mode** (`inline={true}`): Always visible in page flow, allows real-time color selection without modal overlay.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | string | `#3b82f6` | Current color in hex format |
| `onChange` | function | — | Callback fired when color changes: `(color: string) => void` |
| `showSwatches` | boolean | `true` | Show preset color swatches |
| `showAlpha` | boolean | `false` | Show alpha channel slider (future) |
| `swatches` | string[] | Tailwind palette | Array of hex color swatches |
| `inline` | boolean | `false` | Display mode: `true` for always-visible inline, `false` for modal |
| `format` | 'hex' \| 'rgb' \| 'hsl' | 'hex' | Color format (future) |
| `className` | string | — | Additional CSS class names |

## Usage Examples

### Modal Mode (Default)
```tsx
<ColorPicker 
  value="#3b82f6" 
  onChange={handleColorChange}
/>
```

### Inline Mode
```tsx
<ColorPicker 
  value="#3b82f6" 
  onChange={handleColorChange}
  inline={true}
  showSwatches
/>
```

## Accessibility

**WCAG:** 2.1 AA

**Keyboard:** Escape closes modal

**RTL:** Supported via CSS custom properties

**High Contrast:** Supported via CSS tokens

## Storybook

[View Interactive Storybook](https://uikit.waysnx.tech/?path=/docs/media-colorpicker)

## When to Use

Use this component when you need to:

- Allow users to select colors from a visual spectrum picker
- Support both compact modal and always-visible inline displays
- Provide color swatches with hex input

## When NOT to Use

- For simple color inputs without visual feedback (use a plain `<input type="color" />`)
- For read-only color display (use a simple div with background)

## Best Practices

**✓ Good use cases:**
- Settings panels (use inline mode)
- Modal dialogs (use modal mode for compactness)
- Multi-color selection forms (use inline mode in a grid)

---

**Library:** `@waysnx/ui-media`
**Category:** `components`
**Version:** `1.0.1`

## AI & Integration Notes

**Keywords:** colorpicker, color, picker, inline, modal, spectrum, hex

**Semantic Category:** utility

**New in 1.0.1:** `inline` prop for modal/inline display modes

This component is indexed for AI agents, RAG pipelines, and documentation search.
