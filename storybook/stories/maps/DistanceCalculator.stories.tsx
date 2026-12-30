import type { Meta, StoryObj } from '@storybook/react';
import { DistanceCalculator } from '@waysnx/ui-maps';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Maps/DistanceCalculator',
  component: DistanceCalculator,
  parameters: { layout: 'centered' },
  args: {
    from: { formatted: 'Demo start' },
    to: { formatted: 'Demo destination' },
    calculateRoute: async (_, mode) => mode === 'walking'
      ? { distance: '1 km', distanceMeters: 1000, duration: '12 min', durationSeconds: 720 }
      : { distance: '2 km', distanceMeters: 2000, duration: '5 min', durationSeconds: 300 },
  },
  tags: ['autodocs'],
  argTypes: { mode: { control: 'select', options: ['driving', 'walking', 'cycling', 'transit'] } },
  decorators: [(Story) => (<div><TestBadge componentName="Maps" /><Story /></div>)],
} satisfies Meta<typeof DistanceCalculator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WalkingMode: Story = { args: { mode: 'walking' } };
export const ProviderUnavailable: Story = { args: { calculateRoute: undefined } };
