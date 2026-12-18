import type { Meta, StoryObj } from '@storybook/react';
import { DynamicForm, DEFAULT_LAYOUT_SETTINGS } from '@waysnx/ui-form-builder';
import type { JSONSchema, FormLayout } from '@waysnx/ui-form-builder';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Components/DynamicForm',
  component: DynamicForm,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="DynamicForm" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DynamicForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const schema: JSONSchema = {
      type: 'object',
      properties: {
        name: { type: 'string', title: 'Name' },
      },
    };

    const layout: FormLayout = {
      rows: [
        {
          cells: [
            { settings: { fieldName: 'name', controlType: 'input', inputType: 'text', 'x-col-size': 12 } },
          ],
        },
      ],
      settings: {
        ...DEFAULT_LAYOUT_SETTINGS,
        buttons: [{ label: 'Submit', name: 'submit', type: 'submit', appearance: 'primary' }],
      },
    };

    return (
      <div style={{ width: '100%' }}>
        <DynamicForm
          schema={schema}
          formLayout={layout}
          onSubmit={(data) => console.log('Submitted:', data)}
        />
      </div>
    );
  },
};

/**
 * Demonstrates the 12-column layout system with multiple sizing scenarios.
 * 
 * Row 1: Two equal-width fields (6 + 6) using schema x-col-size.
 * Row 2: Two proportional fields (4 + 8) where layout x-col-size overrides schema.
 * Row 3: Three fields (3 + 3 + 6) showing different sizes in one row.
 */
export const ColumnLayout: Story = {
  render: () => {
    const schema: JSONSchema = {
      type: 'object',
      properties: {
        firstName: { type: 'string', title: 'First Name', 'x-col-size': 6 },
        lastName: { type: 'string', title: 'Last Name', 'x-col-size': 6 },
        companyName: { type: 'string', title: 'Company Name', 'x-col-size': 6 },
        jobTitle: { type: 'string', title: 'Job Title', 'x-col-size': 6 },
        country: { type: 'string', title: 'Country', 'x-col-size': 3 },
        state: { type: 'string', title: 'State', 'x-col-size': 3 },
        city: { type: 'string', title: 'City', 'x-col-size': 6 },
      },
    };

    const layout: FormLayout = {
      rows: [
        {
          cells: [
            { settings: { fieldName: 'firstName', controlType: 'input', inputType: 'text' } },
            { settings: { fieldName: 'lastName', controlType: 'input', inputType: 'text' } },
          ],
        },
        {
          cells: [
            { settings: { fieldName: 'companyName', controlType: 'input', inputType: 'text', 'x-col-size': 4 } },
            { settings: { fieldName: 'jobTitle', controlType: 'input', inputType: 'text', 'x-col-size': 8 } },
          ],
        },
        {
          cells: [
            { settings: { fieldName: 'country', controlType: 'input', inputType: 'text' } },
            { settings: { fieldName: 'state', controlType: 'input', inputType: 'text' } },
            { settings: { fieldName: 'city', controlType: 'input', inputType: 'text' } },
          ],
        },
      ],
      settings: {
        ...DEFAULT_LAYOUT_SETTINGS,
        buttons: [{ label: 'Submit', name: 'submit', type: 'submit', appearance: 'primary' }],
      },
    };

    return (
      <div style={{ width: 600 }}>
        <DynamicForm
          schema={schema}
          formLayout={layout}
          onSubmit={(data) => console.log('Submitted:', data)}
        />
      </div>
    );
  },
};

/**
 * Demonstrates nested grids with column sizing.
 *
 * Row 1: Two field groups (6 + 6) appear side by side.
 * Row 2: A normal field (6) and a nested grid (6)
 * appear in the same row.
 */
export const NestedGridLayout: Story = {
  render: () => {
    const schema: JSONSchema = {
      type: 'object',
      properties: {
        firstName: { type: 'string', title: 'First Name' },
        lastName: { type: 'string', title: 'Last Name' },
        email: { type: 'string', format: 'email', title: 'Email' },
        phone: { type: 'string', title: 'Phone' },
        address: { type: 'string', title: 'Address' },
        city: { type: 'string', title: 'City' },
      },
    };

    const layout: FormLayout = {
      rows: [
        {
          cells: [
            {
              settings: { 'x-col-size': 6 },
              nestedGrid: {
                rows: [
                  {
                    cells: [
                      { settings: { fieldName: 'firstName', controlType: 'input', inputType: 'text' } },
                      { settings: { fieldName: 'lastName', controlType: 'input', inputType: 'text' } },
                    ],
                  },
                ],
                settings: { fieldGroup: 'Name' },
              },
            },
            {
              settings: { 'x-col-size': 6 },
              nestedGrid: {
                rows: [
                  {
                    cells: [
                      { settings: { fieldName: 'email', controlType: 'input', inputType: 'email' } },
                      { settings: { fieldName: 'phone', controlType: 'input', inputType: 'tel' } },
                    ],
                  },
                ],
                settings: { fieldGroup: 'Contact' },
              },
            },
          ],
        },
        {
          cells: [
            {
              settings: {
                fieldName: 'address',
                controlType: 'textarea',
                'x-col-size': 6,
              },
            },
            {
              settings: {
                'x-col-size': 6,
              },
              nestedGrid: {
                rows: [
                  {
                    cells: [
                      {
                        settings: {
                          fieldName: 'city',
                          controlType: 'input',
                          inputType: 'text',
                        },
                      },
                    ],
                  },
                ],
                settings: {
                  fieldGroup: 'Location',
                },
              },
            },
          ],
        },
      ],
      settings: {
        ...DEFAULT_LAYOUT_SETTINGS,
        buttons: [{ label: 'Submit', name: 'submit', type: 'submit', appearance: 'primary' }],
      },
    };

    return (
      <div style={{ width: 600 }}>
        <DynamicForm
          schema={schema}
          formLayout={layout}
          onSubmit={(data) => console.log('Submitted:', data)}
        />
      </div>
    );
  },
};
