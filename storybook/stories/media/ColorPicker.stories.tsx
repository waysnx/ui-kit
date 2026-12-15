import type { Meta, StoryObj } from '@storybook/react';
import { useState, useCallback } from 'react';
import { ColorPicker } from '@waysnx/ui-media';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Media/ColorPicker',
  component: ColorPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'color', description: 'Current color (hex, rgb, rgba, hsl, hsla, hsv, hsva)' },
    formats: { description: 'Supported color formats array. If provided, displays interactive dropdown.' },
    defaultFormat: { description: 'Initial format selection. Must be in formats array.' },
    presets: { description: 'Array of preset color strings' },
    recentColors: { description: 'Array of recent colors (consumer-managed)' },
    inline: { control: 'boolean', description: 'true=inline picker, false=modal (default)' },
    disabled: { control: 'boolean', description: 'Disable all interactions' },
    onChange: { action: 'color-changed', description: 'Callback when color changes' },
  },
  decorators: [(Story) => (<div><TestBadge componentName="Media" /><Story /></div>)],
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Default ColorPicker: Original HEX-only behavior. Backward-compatible.
 * No format dropdown, no presets, no recent colors.
 */
export const Default: Story = {
  args: {
    value: '#3b82f6',
  },
  parameters: {
    docs: {
      description: {
        story: 'Default behavior: Modal mode, HEX format only. No dropdown, presets, or recent colors.',
      },
    },
  },
};

/**
 * Multiple Formats: Interactive format dropdown allows switching between all supported formats.
 * User can select HEX, RGB, RGBA, HSL, HSLA, HSV, or HSVA.
 * Color value remains unchanged when switching formats; only the representation changes.
 */
export const MultipleFormats: Story = {
  args: {
    value: '#3b82f6',
    formats: ['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva'],
    defaultFormat: 'hex',
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('#3b82f6');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Interactive format dropdown. Click to select HEX, RGB, RGBA, HSL, HSLA, HSV, or HSVA. Color output updates accordingly.',
      },
    },
  },
};

/**
 * RGBA / Alpha: Format supports transparency.
 * Opacity slider appears when RGBA is selected, disappears when switching to RGB.
 * Alpha value is preserved during format changes.
 */
export const RGBAAlpha: Story = {
  args: {
    value: 'rgba(59, 130, 246, 1)',
    formats: ['rgb', 'rgba'],
    defaultFormat: 'rgba',
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('rgba(59, 130, 246, 1)');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Instructions:</strong>
          <ul>
            <li>Notice the opacity slider below the hue slider (RGBA only)</li>
            <li>Adjust opacity by dragging the alpha slider</li>
            <li>Switch to RGB format in the dropdown to hide the opacity slider</li>
            <li>Switch back to RGBA to verify alpha is preserved</li>
          </ul>
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Opacity slider appears only when RGBA format is selected. Switch between RGB and RGBA to verify automatic slider visibility.',
      },
    },
  },
};

/**
 * HSLA / HSVA: Formats with alpha support.
 * Opacity slider appears automatically for both HSLA and HSVA formats.
 */
export const HSLAHSVAAlpha: Story = {
  args: {
    value: 'hsla(217, 97%, 60%, 1)',
    formats: ['hsl', 'hsla', 'hsv', 'hsva'],
    defaultFormat: 'hsla',
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('hsla(217, 97%, 60%, 1)');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Instructions:</strong>
          <ul>
            <li>Select HSLA or HSVA to show the opacity slider</li>
            <li>Adjust opacity by dragging the alpha slider</li>
            <li>Switch to HSL or HSV to hide the opacity slider</li>
            <li>Switch back to verify alpha is preserved</li>
          </ul>
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'HSLA and HSVA formats automatically show the opacity slider. HSL and HSV hide it.',
      },
    },
  },
};

/**
 * Preset Colors: Supplier-defined color palette.
 * Consumer provides array of preset colors. Clicking a preset updates the color.
 */
export const PresetColors: Story = {
  args: {
    value: '#3b82f6',
    presets: ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'],
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('#3b82f6');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Click any preset color to select it.</strong>
          <br />
          <strong>Current color:</strong> <code>{color}</code>
        </div>
      </div>
    );
  },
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
    const [color, setColor] = useState('#3b82f6');
    const [recent, setRecent] = useState<string[]>(['#ef4444', '#22c55e', '#f97316']);

    const handleColorChange = useCallback((newColor: string) => {
      setColor(newColor);
      setRecent((prev) => [newColor, ...prev.filter((c) => c !== newColor).slice(0, 4)]);
    }, []);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker
          {...args}
          value={color}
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
 * Demonstrates all features working in concert.
 */
export const FullConfiguration: Story = {
  args: {
    value: '#3b82f6',
    formats: ['hex', 'rgb', 'rgba', 'hsl', 'hsla', 'hsv', 'hsva'],
    defaultFormat: 'hex',
    presets: ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6'],
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('#3b82f6');
    const [recent, setRecent] = useState<string[]>(['#ef4444', '#22c55e']);

    const handleColorChange = useCallback((newColor: string) => {
      setColor(newColor);
      setRecent((prev) => [newColor, ...prev.filter((c) => c !== newColor).slice(0, 4)]);
    }, []);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker
          {...args}
          value={color}
          recentColors={recent}
          onChange={handleColorChange}
        />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Format:</strong> Interactive dropdown<br />
          <strong>Presets:</strong> Tailwind color palette<br />
          <strong>Recent:</strong> Consumer-managed list<br />
          <strong>Alpha:</strong> Automatic for RGBA, HSLA, HSVA<br />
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
 * Picker is hidden by default. Click the trigger to open the modal.
 */
export const ModalMode: Story = {
  args: {
    value: '#ef4444',
    formats: ['hex', 'rgb', 'rgba'],
    defaultFormat: 'hex',
    inline: false,
  },
  render: (args) => {
    const [color, setColor] = useState('#ef4444');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Click the trigger button to open the modal picker.</strong>
          <br />
          Current color: <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Modal mode (inline=false): Picker hidden by default. Click the colored square or color input to open the modal.',
      },
    },
  },
};

/**
 * Inline Mode: Always visible.
 * Picker is permanently displayed in the page flow.
 */
export const InlineMode: Story = {
  args: {
    value: '#3b82f6',
    formats: ['hex', 'rgb', 'rgba'],
    defaultFormat: 'hex',
    inline: true,
  },
  render: (args) => {
    const [color, setColor] = useState('#3b82f6');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ColorPicker {...args} value={color} onChange={setColor} />
        <div style={{ fontSize: '12px', color: '#666' }}>
          <strong>Picker is always visible.</strong>
          <br />
          Current color: <code>{color}</code>
        </div>
      </div>
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Inline mode (inline=true): Picker is always visible in the page flow. No modal or trigger button.',
      },
    },
  },
};
