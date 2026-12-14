import type { Meta, StoryObj } from '@storybook/react';
import { ColorPicker } from '@waysnx/ui-media';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Media/ColorPicker',
  component: ColorPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    value: { control: 'color', description: 'Current color as hex (#RRGGBB)' },
    showSwatches: { control: 'boolean', description: 'Show/hide color swatches' },
    showAlpha: { control: 'boolean', description: '[Future] Alpha channel support' },
    inline: { control: 'boolean', description: 'true=inline picker, false=modal (default)' },
    onChange: { action: 'color-changed', description: 'Callback when color changes' },
  },
  decorators: [(Story) => (<div><TestBadge componentName="Media" /><Story /></div>)],
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Default modal mode: Compact trigger with colored preview square and read-only hex input.
 * Click trigger to open modal picker.
 */
export const Default: Story = { 
  args: { value: '#3b82f6', showSwatches: true, inline: false },
  parameters: { docs: { description: { story: 'Modal mode (default). Click the trigger to open the color picker.' } } }
};

/**
 * Inline mode: Always-visible picker in page flow. No modal overlay.
 * Hex input is editable and retains focus during typing.
 */
export const Inline: Story = { 
  args: { value: '#3b82f6', showSwatches: true, inline: true },
  parameters: { docs: { description: { story: 'Inline mode. Picker is always visible. Hex input remains focused while typing.' } } }
};

/**
 * Inline picker with alpha channel placeholder (feature not yet implemented).
 */
export const WithAlpha: Story = { 
  args: { value: '#ef4444', showSwatches: true, showAlpha: true, inline: true },
  parameters: { docs: { description: { story: 'Alpha channel is a future feature and not yet implemented.' } } }
};

/**
 * Custom swatch colors instead of default Tailwind palette.
 */
export const CustomSwatches: Story = { 
  args: { value: '#8b5cf6', showSwatches: true, swatches: ['#ef4444', '#f97316', '#22c55e', '#3b82f6', '#8b5cf6'], inline: true },
  parameters: { docs: { description: { story: 'Custom swatch colors. Click any swatch to select instantly.' } } }
};

/**
 * Inline picker without swatches. Only spectrum, hue slider, and hex input.
 */
export const NoSwatches: Story = { 
  args: { value: '#22c55e', showSwatches: false, inline: true },
  parameters: { docs: { description: { story: 'No swatches shown. Users can only select from spectrum and hue slider.' } } }
};

/**
 * Modal mode with swatches. Compact trigger; full picker opens in modal.
 */
export const ModalMode: Story = { 
  args: { value: '#f97316', showSwatches: true, inline: false },
  parameters: { docs: { description: { story: 'Modal mode with swatches. Click outside or press Escape to close.' } } }
};

/**
 * Styling customization: Override CSS tokens in your app to customize appearance.
 * See README for token list (--wx-color-surface, --wx-color-border, etc.)
 */
export const StylingCustomization: Story = {
  args: { value: '#3b82f6', showSwatches: true, inline: true },
  parameters: { 
    docs: { 
      description: { 
        story: 'ColorPicker uses UI-Core CSS tokens (--wx-color-surface, --wx-color-border, etc.). Override in your app CSS for full customization. Font uses font-family: inherit.'
      }
    }
  }
};


