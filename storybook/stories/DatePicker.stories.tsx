import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DatePicker } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/DatePicker',
  component: DatePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    placeholder: 'Select a date',
    dateFormat: 'MM/dd/yyyy',
  },
  argTypes: {
    dateFormat: {
      control: 'text',
      description: 'Display format. Try dd/MM/yyyy, yyyy-MM-dd or dd MMM yyyy.',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the date picker',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="DatePicker" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

function EditableDatePicker(args: React.ComponentProps<typeof DatePicker>) {
  const [date, setDate] = useState(args.value ?? null);
  return (
    <DatePicker
      {...args}
      value={date}
      onChange={(next) => {
        setDate(next);
        args.onChange?.(next);
      }}
    />
  );
}

export const Default: Story = {
  render: EditableDatePicker,
};

export const WithValue: Story = {
  render: EditableDatePicker,
  args: {
    value: new Date(2026, 2, 31),
    dateFormat: 'dd/MM/yyyy',
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
