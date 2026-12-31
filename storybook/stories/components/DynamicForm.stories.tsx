import { useState } from 'react';
import { Modal } from '@waysnx/ui-feedback';
import type { Meta, StoryObj } from '@storybook/react';
import { DynamicForm, DEFAULT_LAYOUT_SETTINGS } from '@waysnx/ui-form-builder';
import type { JSONSchema, FormLayout } from '@waysnx/ui-form-builder';
import PermissionsForm from '../tree-examples/TreePermissions';
import permissionsSource from '../tree-examples/TreePermissions.tsx?raw';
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

const modalSchema: JSONSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', title: 'Name' },
    age: { type: 'integer', title: 'Age' },
    department: { type: 'string', title: 'Department', enum: ['Design', 'Engineering', 'Sales'] },
    skills: { type: 'array', title: 'Skills', items: { type: 'string', enum: ['React', 'TypeScript', 'CSS'] } },
    contact: { type: 'string', title: 'Preferred contact', enum: ['Email', 'Phone'], 'x-component': 'radio' },
    updates: { type: 'boolean', title: 'Receive updates', 'x-component': 'checkbox' },
    active: { type: 'boolean', title: 'Active profile', 'x-component': 'switch' },
    notes: { type: 'string', title: 'Notes' },
  },
};

const modalLayout: FormLayout = {
  rows: [
    [['name', 'input'], ['age', 'input']],
    [['department', 'select'], ['skills', 'multiselect']],
    [['contact', 'radio']],
    [['updates', 'checkbox'], ['active', 'toggle']],
    [['notes', 'textarea']],
  ].map((row) => ({
    cells: row.map(([fieldName, controlType]) => ({
      settings: { fieldName, controlType, 'x-col-size': 12 / row.length },
    })),
  })),
  settings: { ...DEFAULT_LAYOUT_SETTINGS, buttons: [] },
};

function FormInModal() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Record<string, unknown>>({});

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open form</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Edit profile" size="lg">
        <DynamicForm
          schema={modalSchema}
          formLayout={modalLayout}
          formData={data}
          onFieldChange={(_, __, next) => setData(next)}
        />
      </Modal>
    </>
  );
}

export const InModal: Story = {
  render: () => <FormInModal />,
};

function ResponsiveReviewForm() {
  const [open, setOpen] = useState(false);
  const schema: JSONSchema = {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Employee name', 'x-col-size': 6, 'x-col-size-sm': 6 },
      code: { type: 'string', title: 'Employee reference', 'x-col-size': 6, 'x-col-size-sm': 6 },
      notes: { type: 'string', title: 'Additional information for the regional reviewer' },
      contacts: { type: 'array', title: 'Contacts', 'x-min-items': 1, items: {
        type: 'object', required: ['name'], properties: { name: { type: 'string', title: 'Contact name' } },
      } },
    },
  };
  const layout: FormLayout = {
    settings: { ...DEFAULT_LAYOUT_SETTINGS, buttons: [{ name: 'save', label: 'Save', type: 'submit' }] },
    rows: [
      { cells: [{ settings: { fieldName: 'name' } }, { settings: { fieldName: 'code' } }] },
      { cells: [{ settings: { fieldName: 'notes' } }] },
      { cells: [{ settings: { fieldName: 'contacts' } }] },
    ],
  };
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open responsive form</button>
    <Modal open={open} onClose={() => setOpen(false)} title="Responsive form" size="lg">
      <DynamicForm schema={schema} formLayout={layout} />
    </Modal>
  </>;
}

export const ResponsiveReview: Story = { render: () => <ResponsiveReviewForm /> };

export const OptionSources: Story = {
  render: () => {
    const schema: JSONSchema = {
      type: 'object',
      properties: {
        status: { type: 'string', title: 'Status', enum: ['active', 'inactive'] },
        layoutState: { type: 'string', title: 'Layout-only state' },
        region: {
          type: 'string',
          title: 'Region',
          options: [
            { label: 'North', value: 'north' },
            { label: 'South', value: 'south' },
          ],
        },
        category: {
          type: 'string',
          title: 'Category',
          'x-data': [
            { label: 'Product', value: 'product' },
            { label: 'Service', value: 'service' },
          ],
        },
        country: {
          type: 'string',
          title: 'Country',
          'x-xref-url': '/countries',
          'x-xref-id-prop': 'id',
          'x-xref-display-prop': 'name',
        },
        priority: {
          type: 'string',
          title: 'Priority',
          enum: ['low', 'high'],
          'x-component': 'radio',
        },
        permissions: {
          type: 'array',
          title: 'Permissions',
          items: { type: 'string', enum: ['read', 'write'] },
        },
        tags: {
          type: 'array',
          title: 'Tags',
          options: [
            { label: 'UI', value: 'ui' },
            { label: 'API', value: 'api' },
          ],
        },
        assignee: {
          type: 'string',
          title: 'Assignee',
          'x-component': 'autocomplete',
          options: [
            { label: 'Alex', value: 'alex' },
            { label: 'Sam', value: 'sam' },
          ],
        },
      },
    };

    const layout: FormLayout = {
      rows: [
        { cells: [
          { settings: { fieldName: 'status', 'x-col-size': 3 } },
          { settings: { fieldName: 'region', controlType: 'select', 'x-col-size': 3 } },
          { settings: { fieldName: 'category', controlType: 'select', 'x-col-size': 3 } },
          { settings: { fieldName: 'country', controlType: 'select', 'x-col-size': 3 } },
        ] },
        { cells: [
          // Schema x-component wins over this layout controlType.
          { settings: { fieldName: 'priority', controlType: 'select', 'x-col-size': 4 } },
          { settings: { fieldName: 'permissions', controlType: 'checkbox-group', 'x-col-size': 4 } },
          { settings: { fieldName: 'tags', controlType: 'multiselect', 'x-col-size': 4 } },
        ] },
        { cells: [
          { settings: {
            fieldName: 'layoutState',
            controlType: 'select',
            options: [
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ],
            'x-col-size': 6,
          } },
          { settings: { fieldName: 'assignee', controlType: 'autocomplete', 'x-col-size': 6 } },
        ] },
      ],
      settings: { ...DEFAULT_LAYOUT_SETTINGS },
    };

    return (
      <div style={{ width: 800 }}>
        <DynamicForm
          schema={schema}
          formLayout={layout}
          fetchOptions={async (url) => url === '/countries'
            ? [{ id: 'in', name: 'India' }, { id: 'us', name: 'United States' }]
            : []}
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
      <div style={{ width: 600, maxWidth: '100%' }}>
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
      <div style={{ width: 600, maxWidth: '100%' }}>
        <DynamicForm
          schema={schema}
          formLayout={layout}
          onSubmit={(data) => console.log('Submitted:', data)}
        />
      </div>
    );
  },
};

export const TreePermissions: Story = {
  parameters: { docs: { source: { code: permissionsSource, language: 'tsx', type: 'code' } } },
  render: () => <PermissionsForm />,
};
