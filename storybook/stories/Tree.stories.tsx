import type { Meta, StoryObj } from '@storybook/react';
import { DefaultTree } from './tree-examples/DefaultTree';
import defaultSource from './tree-examples/DefaultTree.tsx?raw';
import { Tree, type TreeProps } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';
import Actions, { sampleTreeData } from './tree-examples/NodeActions';
import actionsSource from './tree-examples/NodeActions.tsx?raw';
import Remote, { departments } from './tree-examples/DynamicData';
import remoteSource from './tree-examples/DynamicData.tsx?raw';
import { DepartmentIcon } from './tree-examples/DepartmentIcon';
import iconSource from './tree-examples/DepartmentIcon.tsx?raw';

const meta = {
  title: 'Components/Tree',
  component: Tree,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Tree label',
    },
    selectionMode: { control: 'select', options: ['checkbox', 'none', 'single', 'multiple'] },
    cascadeSelection: { control: 'boolean', description: 'Link parent and child checkboxes' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean', description: 'Allow browsing without editing' },
    selectableOnlyLeaves: { control: 'boolean' },
    defaultExpandAll: { control: 'boolean', description: 'Changing this resets the Default preview' },
    expandOnClick: { control: 'boolean' },
    showExpandAll: { control: 'boolean' },
    showLines: { control: 'boolean' },
    showIcons: { control: 'boolean' },
    searchable: { control: 'boolean' },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    maxHeight: { control: { type: 'number', min: 50, step: 25 }, description: 'Scroll area height limit in pixels' },
    loading: { control: 'boolean' },
    actionDisplay: { control: 'select', options: ['hover', 'always', 'menu'], description: 'Try in Node Actions' },
  },
  decorators: [
    (Story, context) => (
      <div data-tree-story={context.id} style={{ width: "min(420px, 90vw)" }}>
        <TestBadge componentName="Tree" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

// Docs mounts every example together. Keep each automatic axe scan on its own preview.
const previewChecks = (story: string, code?: string) => ({
  docs: {
    source: code ? { code, language: 'tsx', type: 'code' } : {
      language: 'tsx',
      transform: (jsx: string, { args }: { args: TreeProps }) => {
        // Storybook omits false booleans, including props whose Tree default is true.
        const explicitFalse = (['defaultExpandAll', 'cascadeSelection', 'showLines'] as const)
          .filter(key => args[key] === false && !jsx.includes(key + '='))
          .map(key => ' ' + key + '={false}').join('');
        const imports = story === 'default'
          ? defaultSource.replace("import { DepartmentIcon } from './DepartmentIcon';", iconSource)
          : "import { Tree } from '@waysnx/ui-core';";
        return [
          imports,
          story === 'nested-tree' ? iconSource : '',
          'export default function Example() {',
          '  return (',
          // Production builds can shorten component names in the generated JSX.
          jsx.replace(/<([\w$]+)(?=[\s/>])/g, (tag, name) => {
            if (name === Tree.name || name === 'Tree') return '<Tree' + explicitFalse;
            if (name === DefaultTree.name || name === 'DefaultTree') return '<DefaultTree' + explicitFalse;
            if (name === DepartmentIcon.name) return '<DepartmentIcon';
            return tag;
          }).split('\n').map(line => '    ' + line).join('\n'),
          '  );',
          '}',
        ].join('\n');
      },
    },
  },
  a11y: { element: `[data-tree-story="components-tree--${story}"]` },
});

export const Default: Story = {
  parameters: previewChecks('default'),
  args: {
    data: sampleTreeData, label: 'Permissions', selectionMode: 'checkbox',
    cascadeSelection: true, disabled: false, readOnly: false, selectableOnlyLeaves: false,
    defaultExpandAll: true, expandOnClick: false, showExpandAll: false, showLines: true,
    showIcons: false, searchable: false, size: 'md', loading: false,
  },
  argTypes: { actionDisplay: { table: { disable: true } } },
  render: args => <DefaultTree {...args} />,
};

export const SelectionModes: Story = {
  parameters: previewChecks('selection-modes'),
  args: { data: sampleTreeData },
  render: args => <>{(['none', 'single', 'multiple', 'checkbox'] as const).map(mode =>
    <Tree key={mode} {...args} label={mode} selectionMode={mode} defaultExpandedKeys={['1']} />)}</>,
};

export const NestedTree: Story = {
  parameters: previewChecks('nested-tree'),
  args: {
    showIcons: true, label: 'Departments', data: [{
      value: 0, name: 'Organization', icon: <DepartmentIcon />,
      options: [{
        value: 1, name: 'Finance', icon: <DepartmentIcon />,
        options: [{
          value: 2, name: 'Payroll', icon: <DepartmentIcon />,
          options: [
            { value: 3, name: 'International payroll processing and reporting', icon: <DepartmentIcon document /> },
            { value: 4, name: 'Accounting', icon: <DepartmentIcon document /> },
          ],
        }],
      }],
    }],
  },
};

export const Permissions: Story = {
  parameters: previewChecks('permissions'),
  args: { data: [{ value: 0, name: 'Users', options: [
    { value: 1, name: 'View' }, { value: 2, name: 'Edit' }, { value: 3, name: 'Delete', disabled: true },
  ] }], defaultValue: [1] },
  render: args => <><Tree {...args} label="Editable" /><Tree {...args} label="Read only" readOnly />
    <Tree {...args} label="Disabled" disabled /></>,
};

export const SearchAndExpansion: Story = {
  parameters: previewChecks('search-and-expansion'),
  args: { data: sampleTreeData, searchable: true, showExpandAll: true, defaultExpandAll: false, maxHeight: 180 },
};

export const NodeActions: Story = {
  parameters: previewChecks('node-actions', actionsSource),
  args: { data: sampleTreeData, selectionMode: 'single', actionDisplay: 'hover' },
  render: args => <Actions {...args} />,
};

export const DynamicData: Story = {
  parameters: previewChecks('dynamic-data', remoteSource),
  args: { data: departments },
  render: args => <Remote {...args} />,
};
