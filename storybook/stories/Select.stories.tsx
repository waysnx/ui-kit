import type { Meta, StoryObj } from '@storybook/react';
import { Select, type SelectValue } from '@waysnx/ui-core';
import { useState } from 'react';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/Select',
  component: Select,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disable the select',
    },
    required: {
      control: 'boolean',
      description: 'Mark as required',
    },
    label: {
      control: 'text',
      description: 'Select label',
    },
    placeholder: {
      control: 'text',
      description: 'Custom placeholder displayed when no value is selected',
    },
    multiple: {
      control: 'boolean',
      description: 'Enable multiple selection',
    },
    preserveValueType: {
      control: false,
      description:
        'Preserve numeric and mixed option value types when enabled. ' +
        'By default, Select emits strings or string arrays. ' +
        'See the NumericValues story.',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="Select" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<any>;

const countryOptions = [
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'ca', label: 'Canada' },
  { value: 'au', label: 'Australia' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
];

const numericOptions = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
  { value: 3, label: 'Three' },
];

const mixedOptions = [
  { value: 1, label: 'Numeric One' },
  { value: '1', label: 'String One' },
  { value: 2, label: 'Numeric Two' },
];

export const Default: Story = {
  args: {
    label: 'Select Country',
    options: countryOptions,
  },
};

export const WithValue: Story = {
  args: {
    label: 'Select Country',
    options: countryOptions,
    value: 'us',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Country',
    options: countryOptions,
    disabled: true,
  },
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Select
        {...args}
        multiple={false}
      />
      <Select
        {...args}
        label="Countries"
        multiple
        showSelectAll
      />
    </div>
  ),
};

export const Required: Story = {
  args: {
    label: 'Country',
    options: countryOptions,
    required: true,
  },
};

export const WithError: Story = {
  args: {
    label: 'Country',
    options: countryOptions,
    onError: () => {},
  },
};

export const LongList: Story = {
  args: {
    label: 'Select Country',
    options: [
      ...countryOptions,
      { value: 'jp', label: 'Japan' },
      { value: 'cn', label: 'China' },
      { value: 'in', label: 'India' },
      { value: 'br', label: 'Brazil' },
      { value: 'mx', label: 'Mexico' },
      { value: 'es', label: 'Spain' },
      { value: 'it', label: 'Italy' },
      { value: 'nl', label: 'Netherlands' },
      { value: 'se', label: 'Sweden' },
    ],
  },
};

export const NumericValues: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Select and MultiSelect emit string values by default. ' +
          'Enable preserveValueType to retain numeric and mixed ' +
          'option values. Numeric and string IDs remain distinct ' +
          'in typed mode.',
      },
    },
  },
  render: () => {
    const [legacyValue, setLegacyValue] =
      useState<string | string[]>("");
    const [typedValue, setTypedValue] =
      useState<SelectValue>("");
    const [legacyMultiple, setLegacyMultiple] =
      useState<string | string[]>([]);
    const [typedMultiple, setTypedMultiple] =
      useState<SelectValue>([]);

    return (
      <div
        style={{
          display: 'grid',
          gap: 16,
          width: 320,
        }}
      >
        <div>
          <Select
            label="Default Select"
            options={numericOptions}
            placeholder="Choose a number"
            value={legacyValue}
            onChange={setLegacyValue}
          />
          <pre>{JSON.stringify(legacyValue)}</pre>
        </div>
        <div>
          <Select
            label="Typed Select"
            options={mixedOptions}
            placeholder="Choose a typed value"
            preserveValueType
            value={typedValue}
            onChange={setTypedValue}
          />
          <pre>{JSON.stringify(typedValue)}</pre>
        </div>
        <div>
          <Select
            label="Default MultiSelect"
            options={numericOptions}
            placeholder="Choose numbers"
            multiple
            showSelectAll
            value={legacyMultiple}
            onChange={setLegacyMultiple}
          />
          <pre>{JSON.stringify(legacyMultiple)}</pre>
        </div>
        <div>
          <Select
            label="Typed MultiSelect"
            options={mixedOptions}
            placeholder="Choose typed values"
            preserveValueType
            multiple
            showSelectAll
            value={typedMultiple}
            onChange={setTypedMultiple}
          />
          <pre>{JSON.stringify(typedMultiple)}</pre>
        </div>
      </div>
    );
  },
};
