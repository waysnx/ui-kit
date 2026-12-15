# ColorPicker

Color selection with format control, automatic alpha handling, presets, and consumer-managed recent colors.

## Purpose

Enable color selection with support for HEX, RGB, RGBA, HSL, HSLA, HSV, and HSVA formats. Alpha slider appears automatically for formats that support it. Supports both modal (default) and inline display modes. Consumers supply presets and manage recent color history.

## Installation

```bash
npm install @waysnx/ui-media
```

## Import

```typescript
import { ColorPicker } from '@waysnx/ui-media';
```

## Modes

**Modal Mode** (`inline={false}`, default): Hidden initially, opens when user clicks the trigger button with colored preview and read-only color display. Closes on color selection, pressing Escape, or clicking outside.

**Inline Mode** (`inline={true}`): Always visible in page flow with real-time interaction.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | string | `#3b82f6` | Current color (any supported format) |
| `onChange` | (color: string) => void | — | Callback when color changes |
| `formats` | ColorFormat[] | `['hex', 'rgb', 'rgba']` | Supported formats array. If omitted, defaults to 3 formats. If provided, overrides default. Supply ['hex'] for HEX only. |
| `defaultFormat` | ColorFormat | First in `formats` or 'hex' | Initial format selection |
| `presets` | string[] | undefined | Preset colors array (consumer-controlled) |
| `recentColors` | string[] | undefined | Recent colors array (consumer-managed) |
| `inline` | boolean | `false` | Display mode: true = inline, false = modal |
| `className` | string | '' | Additional CSS classes |
| `disabled` | boolean | `false` | Disable interactions |
| `ariaLabel` | string | 'Open color picker' | Trigger button accessibility label (modal mode) |

## Usage Examples

### HEX Only (Backward Compatible)
```tsx
<ColorPicker 
  value="#3b82f6" 
  onChange={handleColorChange}
/>
```

### Multiple Formats with Interactive Dropdown
```tsx
<ColorPicker 
  value="#3b82f6"
  formats={['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva']}
  defaultFormat="hex"
  onChange={handleColorChange}
/>
```

### RGBA with Automatic Alpha Slider
```tsx
<ColorPicker
  value="rgba(59, 130, 246, 1)"
  formats={['rgb', 'rgba']}
  defaultFormat="rgba"
  onChange={handleColorChange}
/>
// Alpha slider appears only when RGBA is selected
```

### Inline Mode with Presets
```tsx
<ColorPicker
  value="#3b82f6"
  presets={['#FF0000', '#00FF00', '#0000FF']}
  inline={true}
  onChange={handleColorChange}
/>
```

### With Consumer-Managed Recent Colors
```tsx
const [color, setColor] = useState('#3b82f6');
const [recent, setRecent] = useState<string[]>([]);

const handleColorChange = (newColor: string) => {
  setColor(newColor);
  setRecent([newColor, ...recent.filter(c => c !== newColor).slice(0, 4)]);
};

<ColorPicker
  value={color}
  recentColors={recent}
  onChange={handleColorChange}
/>
```

## Features

- **7 Color Formats:** HEX, RGB, RGBA, HSL, HSLA, HSV, HSVA
- **Automatic Alpha:** Opacity slider appears only for alpha-supporting formats
- **Format Dropdown:** Interactive dropdown when 2+ formats supplied
- **Preset Colors:** Consumer-supplied static palette
- **Recent Colors:** Consumer-managed history (not stored internally)
- **Keyboard Support:** Arrow keys, Escape, click-outside
- **Full Accessibility:** ARIA labels, keyboard navigation
- **100% Backward Compatible:** No new features enabled by default

## Accessibility

**WCAG:** 2.1 AA

**Keyboard:**
- Escape closes modal
- Arrow keys adjust spectrum and hue sliders
- Tab/Shift+Tab navigate controls

**ARIA:** Full ARIA labels on all controls

**RTL:** Supported via CSS custom properties

**High Contrast:** Supported via CSS tokens

## When to Use

- Allow users to select colors with visual spectrum picker
- Support multiple color formats (RGB, HSL, HSV, etc.)
- Provide transparency/alpha control automatically
- Support both compact modal and always-visible inline displays
- Maintain color history for quick reselection

## When NOT to Use

- For simple color inputs without visual feedback (use `<input type="color" />`)
- For read-only color display (use a simple div with background)
- For simple hex-only color input (use basic HTML input)

---

**Library:** `@waysnx/ui-media`
**Category:** `components`
**Version:** `1.0.1`

## AI & Integration Notes

**Keywords:** colorpicker, color, picker, inline, modal, spectrum, hex, rgb, hsl, hsv, alpha, transparency, formats, presets, recent-colors

**Semantic Category:** utility

**Features:** 
- Modal and inline display modes
- 7 color formats with interactive dropdown (2+ formats)
- Automatic alpha slider for RGBA, HSLA, HSVA
- Consumer-supplied preset colors
- Consumer-managed recent colors
- Full keyboard and accessibility support
- 100% backward compatible

This component is indexed for AI agents, RAG pipelines, and documentation search.
