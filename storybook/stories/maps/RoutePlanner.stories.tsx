import type { Meta, StoryObj } from '@storybook/react';
import { RoutePlanner } from '@waysnx/ui-maps';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Maps/RoutePlanner',
  component: RoutePlanner,
  parameters: { layout: 'centered' },
  args: {
    stops: ['Demo start', 'Demo waypoint', 'Demo destination'].map((formatted, order) => ({
      id: String(order), order, address: { formatted },
    })),
  },
  render: args => <div style={{ width: 400 }}><RoutePlanner {...args} /></div>,
  tags: ['autodocs'],
  argTypes: { showGetDirections: { control: 'boolean' } },
  decorators: [(Story) => (<div><TestBadge componentName="Maps" /><Story /></div>)],
} satisfies Meta<typeof RoutePlanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithDirections: Story = {
  args: {
    calculateRoute: async () => ({ distance: '2 km', distanceMeters: 2000, duration: '5 min', durationSeconds: 300 }),
  },
};
