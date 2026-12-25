import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { TimePicker } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/TimePicker',
  component: TimePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    placeholder: 'Select a time',
    timeFormat: 'h:mm aa',
    timeIntervals: 15,
  },
  argTypes: {
    timeFormat: {
      control: 'text',
      description: 'Display format. Try HH:mm or h:mm aa.',
    },
    timeIntervals: {
      control: 'select',
      options: [5, 10, 15, 30, 60],
      description: 'Minutes between available times.',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the time picker',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="TimePicker" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

function EditableTimePicker(args: React.ComponentProps<typeof TimePicker>) {
  const [value, setValue] = useState(args.value ?? null);
  return (
    <TimePicker
      {...args}
      value={value}
      onChange={(next) => {
        setValue(next);
        args.onChange?.(next);
      }}
    />
  );
}

export const Default: Story = {
  render: EditableTimePicker,
};

export const WithValue: Story = {
  render: EditableTimePicker,
  args: {
    value: new Date(2026, 2, 31, 14, 30),
    timeFormat: 'HH:mm',
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
