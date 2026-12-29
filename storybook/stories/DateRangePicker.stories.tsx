import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DateRangePicker } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/DateRangePicker',
  component: DateRangePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    placeholder: 'Select date range',
    dateFormat: 'MM/dd/yyyy',
  },
  argTypes: {
    dateFormat: {
      control: 'text',
      description: 'Display format. Try dd/MM/yyyy or yyyy-MM-dd.',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the date range picker',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="DateRangePicker" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DateRangePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

function EditableDateRangePicker(args: React.ComponentProps<typeof DateRangePicker>) {
  const [[startDate, endDate], setRange] = useState<[Date | null, Date | null]>([
    args.startDate ?? null,
    args.endDate ?? null,
  ]);
  return (
    <DateRangePicker
      {...args}
      startDate={startDate}
      endDate={endDate}
      onChange={(next) => {
        setRange(next);
        args.onChange?.(next);
      }}
    />
  );
}

export const Default: Story = {
  render: EditableDateRangePicker,
};

export const WithValue: Story = {
  render: EditableDateRangePicker,
  args: {
    startDate: new Date(2026, 2, 1),
    endDate: new Date(2026, 2, 31),
    dateFormat: 'dd/MM/yyyy',
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
