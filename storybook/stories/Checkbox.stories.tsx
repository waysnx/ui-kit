import type { Meta, StoryObj } from '@storybook/react';
import { Checkbox } from '@waysnx/ui-core';
import { useState } from 'react';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disable the checkbox',
    },
    label: {
      control: 'text',
      description: 'Checkbox label',
    },
    groupLabel: {
      control: 'text',
      description:
        'Identifies Checkbox Group mode even when options are empty or loading.',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="Checkbox" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

const checkboxOptions = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
  { value: 'option3', label: 'Option 3' },
];

const emptyCheckboxOptions: {
  value: string | number;
  label: string;
}[] = [];

const fetchCheckboxOptions = async (_url: string) => {
  await new Promise<void>((resolve) => setTimeout(resolve, 700));
  return [
    { id: 1, name: 'Read' },
    { id: 2, name: 'Write' },
    { id: 3, name: 'Delete' },
  ];
};

export const Default: Story = {
  args: {
    label: 'Accept terms and conditions',
  },
};

export const Checked: Story = {
  args: {
    label: 'I agree to the terms',
    checked: true,
  },
};

export const Disabled: Story = {
  args: {
    label: 'Disabled checkbox',
    disabled: true,
  },
};

export const DisabledChecked: Story = {
  args: {
    label: 'Disabled and checked',
    disabled: true,
    checked: true,
  },
};

export const Interactive: Story = {
  render: () => {
    const [checked, setChecked] = useState(false);
    return (
      <Checkbox
        label="Interactive checkbox"
        checked={checked}
        onChange={(val) => setChecked(val as boolean)}
      />
    );
  },
};

export const MultipleOptions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Checkbox Group supports static and dynamically loaded ' +
          'options. Providing groupLabel keeps the component in ' +
          'group mode while options are empty or loading.',
      },
    },
  },
  render: () => {
    const [selected, setSelected] =
      useState<(string | number)[]>([]);
    const [xrefSelected, setXrefSelected] =
      useState<(string | number)[]>([]);

    return (
      <div
        style={{
          display: 'grid',
          gap: 16,
          width: 320,
        }}
      >
        <div>
          <Checkbox
            groupLabel="Choose options"
            options={checkboxOptions}
            value={selected}
            onChange={(val) => {
              if (Array.isArray(val)) {
                setSelected(val);
              }
            }}
          />
          <pre>{JSON.stringify(selected)}</pre>
        </div>
        <Checkbox
          groupLabel="Empty option group"
          options={emptyCheckboxOptions}
          value={emptyCheckboxOptions.map((option) => option.value)}
        />
        <div>
          <Checkbox
            groupLabel="Dynamic permissions"
            options={emptyCheckboxOptions}
            value={xrefSelected}
            fetchOptions={fetchCheckboxOptions}
            xrefUrl="/storybook/checkbox-options"
            xrefIdProp="id"
            xrefDisplayProp="name"
            onChange={(val) => {
              if (Array.isArray(val)) {
                setXrefSelected(val);
              }
            }}
          />
          <pre>{JSON.stringify(xrefSelected)}</pre>
        </div>
      </div>
    );
  },
};
