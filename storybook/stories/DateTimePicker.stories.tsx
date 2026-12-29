import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DateTimePicker } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/DateTimePicker',
  component: DateTimePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    placeholder: 'Select date and time',
    dateFormat: 'MM/dd/yyyy h:mm aa',
    timeIntervals: 15,
  },
  argTypes: {
    dateFormat: {
      control: 'text',
      description: 'Display format. Try dd/MM/yyyy HH:mm or yyyy-MM-dd h:mm aa.',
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
      description: 'Disable the date time picker',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="DateTimePicker" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DateTimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

function EditableDateTimePicker(args: React.ComponentProps<typeof DateTimePicker>) {
  const [value, setValue] = useState(args.value ?? null);
  return (
    <DateTimePicker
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
  render: EditableDateTimePicker,
};

export const WithValue: Story = {
  render: EditableDateTimePicker,
  args: {
    value: new Date(2026, 2, 31, 14, 30),
    dateFormat: 'dd/MM/yyyy HH:mm',
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
