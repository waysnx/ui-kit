import type { Meta, StoryObj } from '@storybook/react';
import { useState, useCallback } from 'react';
import { ColorPicker } from '@waysnx/ui-media';
import type { ColorPickerProps, ColorFormat } from '@waysnx/ui-media';
import { TestBadge } from '../TestBadge';

const ALL_FORMATS: ColorFormat[] = ['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva'];

const KEYBOARD_HELP =
  'Keyboard: Tab moves between Saturation, Brightness, Hue and Opacity sliders. ' +
  'Arrow keys change the focused value by 1 (Shift+Arrow or PageUp/PageDown by 10); Home/End jump to the minimum/maximum.';

/**
 * Renders the real ColorPicker with story args and shows the emitted value.
 *
 * `value` and `defaultFormat` are initial values in the component, so the picker is
 * remounted (via `key`) when those controls change. `formats`, `presets`, `inline`,
 * `disabled`, etc. are passed straight through.
 */
function PickerWithOutput({
  children,
  ...args
}: ColorPickerProps & { children?: React.ReactNode }) {
  const [color, setColor] = useState(args.value ?? '#3b82f6');
  const { onChange } = args;
  const handleChange = useCallback(
    (next: string) => {
      setColor(next);
      onChange?.(next);
    },
    [onChange]
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <ColorPicker {...args} onChange={handleChange} />
      <div style={{ fontSize: '12px', color: '#666' }}>
        {children}
        <strong>Emitted value:</strong> <code>{color}</code>
      </div>
    </div>
  );
}

const renderWithOutput =
  (children?: React.ReactNode) =>
  (args: ColorPickerProps) => (
    <PickerWithOutput
      key={`${args.value ?? ''}|${args.defaultFormat ?? ''}|${args.inline ? 'inline' : 'modal'}`}
      {...args}
    >
      {children}
    </PickerWithOutput>
  );

const meta = {
  title: 'Media/ColorPicker',
  component: ColorPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: 'text',
      description: 'Initial color in any supported format (hex, rgb, rgba, hsl, hsla, hsv, hsva)',
    },
    formats: {
      control: 'check',
      options: ALL_FORMATS,
      description:
        'Formats offered in the format dropdown. Defaults to ["hex", "rgb", "rgba"]. The dropdown is shown when more than one format is supported.',
    },
    defaultFormat: {
      control: 'select',
      options: ALL_FORMATS,
      description: 'Initially selected format. Falls back to the first entry of `formats` if not supported.',
    },
    presets: { control: 'object', description: 'Array of preset color strings' },
    recentColors: { control: 'object', description: 'Array of recent colors (consumer-managed)' },
    inline: { control: 'boolean', description: 'true = inline picker, false = modal (default)' },
    disabled: { control: 'boolean', description: 'Disable all interactions' },
    ariaLabel: { control: 'text', description: 'Accessible name of the modal trigger button' },
    onChange: { action: 'color-changed', description: 'Called with the color in the selected format' },
  },
  decorators: [(Story) => (<div><TestBadge componentName="Media" /><Story /></div>)],
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Default ColorPicker: modal mode with the default formats (HEX, RGB, RGBA).
 */
export const Default: Story = {
  args: {
    value: '#3b82f6',
  },
  render: renderWithOutput(),
  parameters: {
    docs: {
      description: {
        story:
          'Default behavior: modal mode. When `formats` is omitted the dropdown offers HEX, RGB and RGBA and starts on HEX. ' +
          'Use the `formats` and `defaultFormat` controls to change what is offered.',
      },
    },
  },
};

/**
 * Multiple Formats: the format dropdown lists every entry of `formats`.
 * Selecting a format changes the input value and the emitted value.
 */
export const MultipleFormats: Story = {
  args: {
    value: '#3b82f6',
    formats: ALL_FORMATS,
    defaultFormat: 'hex',
    inline: true,
  },
  render: renderWithOutput(
    <p style={{ margin: '0 0 8px' }}>
      Pick a format from the dropdown, or use the <code>formats</code> / <code>defaultFormat</code> controls.
    </p>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The dropdown shows every format in the `formats` array (HEX, RGB, RGBA, HSL, HSLA, HSV, HSVA here). ' +
          'Changing it updates the color input and the value passed to `onChange`.',
      },
    },
  },
};

/**
 * Alpha transitions between RGB/RGBA and HSL/HSLA.
 */
export const RGBAAlpha: Story = {
  args: {
    value: 'rgba(59, 130, 246, 0.5)',
    formats: ['rgb', 'rgba', 'hsl', 'hsla'],
    defaultFormat: 'rgba',
    inline: true,
  },
  render: renderWithOutput(
    <div>
      <strong>Alpha rules when changing format:</strong>
      <ul style={{ margin: '4px 0 8px', paddingLeft: '18px' }}>
        <li>RGBA → RGB: alpha resets to 100% (opacity slider hidden)</li>
        <li>HSLA → HSL: alpha resets to 100%</li>
        <li>RGBA → HSLA: alpha is preserved (starts here at 50%)</li>
        <li>RGB → RGBA: alpha starts at 100%</li>
      </ul>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Starts as RGBA at 50% opacity. Switch to HSLA to see the alpha preserved; switch to RGB (or HSL) and back to see it reset to 100%.',
      },
    },
  },
};

/**
 * HSLA / HSVA: alpha-capable HSL and HSV formats.
 */
export const HSLAHSVAAlpha: Story = {
  args: {
    value: 'hsla(217, 91%, 60%, 0.4)',
    formats: ['hsl', 'hsla', 'hsv', 'hsva'],
    defaultFormat: 'hsla',
    inline: true,
  },
  render: renderWithOutput(
    <ul style={{ margin: '0 0 8px', paddingLeft: '18px' }}>
      <li>HSLA ↔ HSVA keeps the current alpha</li>
      <li>HSLA → HSL or HSVA → HSV resets alpha to 100%</li>
      <li>HSL → HSLA or HSV → HSVA starts at 100%</li>
    </ul>
  ),
  parameters: {
    docs: {
      description: {
        story: 'HSLA and HSVA show the opacity slider; HSL and HSV hide it and emit opaque values.',
      },
    },
  },
};

/**
 * Preset Colors: consumer-defined palette.
 */
export const PresetColors: Story = {
  args: {
    value: '#3b82f6',
    presets: ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'],
    inline: true,
  },
  render: renderWithOutput(<p style={{ margin: '0 0 8px' }}>Click any preset color to select it.</p>),
  parameters: {
    docs: {
      description: {
        story: 'Preset colors section displays only when presets array is provided. Click any swatch to select that color.',
      },
    },
  },
};

/**
 * Recent Colors: Consumer-managed color history.
 * Application maintains the recent-colors array in state.
 * Component displays them and notifies app via onChange when selected.
 */
export const RecentColors: Story = {
  args: {
    value: '#3b82f6',
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState(args.value ?? '#3b82f6');
    const [recent, setRecent] = useState<string[]>(['#ef4444', '#22c55e', '#f97316']);
    const { onChange } = args;

    const handleColorChange = useCallback((newColor: string) => {
      setColor(newColor);
      setRecent((prev) => [newColor, ...prev.filter((c) => c !== newColor).slice(0, 4)]);
      onChange?.(newColor);
    }, [onChange]);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker
          {...args}
          recentColors={recent}
          onChange={handleColorChange}
        />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Recent colors (consumer-managed):</strong>
          <br />
          {recent.length > 0 ? recent.join(', ') : 'No recent colors'}
          <br />
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Recent colors section displays the array provided by the consumer. App manages the array; component only displays and allows selection.',
      },
    },
  },
};

/**
 * Full Configuration: Multiple formats, presets, and recent colors together.
 */
export const FullConfiguration: Story = {
  args: {
    value: '#3b82f6',
    formats: ALL_FORMATS,
    defaultFormat: 'hex',
    presets: ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6'],
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState(args.value ?? '#3b82f6');
    const [recent, setRecent] = useState<string[]>(['#ef4444', '#22c55e']);
    const { onChange } = args;

    const handleColorChange = useCallback((newColor: string) => {
      setColor(newColor);
      setRecent((prev) => [newColor, ...prev.filter((c) => c !== newColor).slice(0, 4)]);
      onChange?.(newColor);
    }, [onChange]);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker
          key={args.defaultFormat}
          {...args}
          recentColors={recent}
          onChange={handleColorChange}
        />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Format:</strong> Interactive dropdown<br />
          <strong>Presets:</strong> Tailwind color palette<br />
          <strong>Recent:</strong> Consumer-managed list<br />
          <strong>Alpha:</strong> Shown for RGBA, HSLA, HSVA<br />
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'All features enabled: Interactive format dropdown, preset colors, recent colors, and automatic alpha handling.',
      },
    },
  },
};

/**
 * Modal Mode: Default display mode.
 */
export const ModalMode: Story = {
  args: {
    value: '#ef4444',
    formats: ['hex', 'rgb', 'rgba'],
    defaultFormat: 'hex',
    inline: false,
    ariaLabel: 'Open color picker',
  },
  render: renderWithOutput(
    <p style={{ margin: '0 0 8px' }}>
      Click the swatch or focus it and press Enter/Space. Focus moves into the dialog and stays there
      (Tab / Shift+Tab wrap). Escape or a backdrop click closes it and returns focus to the swatch.
      <br />
      {KEYBOARD_HELP}
    </p>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Modal mode (inline=false): an accessible dialog (role="dialog", aria-modal="true", named "Color picker") opened from a real button. ' +
          'Focus is trapped while open and returned to the trigger on close.',
      },
    },
  },
};

/**
 * Inline Mode: Always visible.
 */
export const InlineMode: Story = {
  args: {
    value: '#3b82f6',
    formats: ['hex', 'rgb', 'rgba'],
    defaultFormat: 'hex',
    inline: true,
  },
  render: renderWithOutput(<p style={{ margin: '0 0 8px' }}>{KEYBOARD_HELP}</p>),
  parameters: {
    docs: {
      description: {
        story: 'Inline mode (inline=true): Picker is always visible in the page flow. No trigger, dialog or focus trap.',
      },
    },
  },
};
