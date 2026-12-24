import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Alert } from '@waysnx/ui-feedback';
import { TestBadge } from '../TestBadge';

const meta = {
  title: 'Components/Alert',
  component: Alert,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '500px' }}>
        <TestBadge componentName="Alert" />
        <Story />
      </div>
    ),
  ],
  argTypes: {
    severity: {
      control: 'select',
      options: ['info', 'success', 'warning', 'error'],
      description: 'Alert severity level (takes precedence over type)',
    },
    type: {
      control: 'select',
      options: ['info', 'success', 'warning', 'error'],
      description: 'Backward compatibility alias for severity (deprecated, use severity)',
    },
    closable: {
      control: 'boolean',
      description: 'Show close button',
    },
    duration: {
      control: 'number',
      description: 'Auto-dismiss duration in milliseconds (0 = never)',
    },
    message: {
      control: 'text',
      description: 'Alert message (use children for custom content)',
    },
    children: {
      control: false,
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    severity: 'info',
    message: 'This is an informational alert.',
    closable: true,
    duration: 0,
  },
};

export const Info: Story = {
  args: {
    severity: 'info',
    message: 'Here is some information you should know.',
  },
};

export const Success: Story = {
  args: {
    severity: 'success',
    message: 'Operation completed successfully!',
  },
};

export const Warning: Story = {
  args: {
    severity: 'warning',
    message: 'Please review this important warning before proceeding.',
  },
};

export const Error: Story = {
  args: {
    severity: 'error',
    message: 'An error occurred. Please try again.',
  },
};

export const AutoDismiss: Story = {
  render: () => {
    const [visible, setVisible] = useState(false);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {visible && (
          <Alert
            severity="success"
            message="This alert will dismiss automatically after 3 seconds."
            duration={3000}
            onClose={() => setVisible(false)}
          />
        )}
        <button onClick={() => setVisible(true)}>Show Alert Again</button>
      </div>
    );
  },
};

export const WithoutCloseButton: Story = {
  args: {
    severity: 'info',
    message: 'This alert cannot be dismissed manually.',
    closable: false,
    duration: 0,
  },
};

export const OnClose: Story = {
  render: () => {
    const [lastDismissed, setLastDismissed] = useState<string | null>(null);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Alert
          severity="success"
          message="Click the close button to test the callback."
          onClose={() => setLastDismissed(`Dismissed at ${new Date().toLocaleTimeString()}`)}
        />
        {lastDismissed && (
          <div style={{ padding: '12px', backgroundColor: '#f0f0f0', borderRadius: '4px' }}>
            <strong>Last dismissed:</strong> {lastDismissed}
          </div>
        )}
      </div>
    );
  },
};

export const WithChildren: Story = {
  render: () => (
    <Alert severity="info">
      <strong>Custom content:</strong> You can pass any React content as children.
    </Alert>
  ),
};

export const BackwardCompatibility: Story = {
  args: {
    type: 'warning',
    message: 'Using the legacy "type" prop still works.',
  },
};
