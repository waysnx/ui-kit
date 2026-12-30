// @ts-nocheck
import type { Meta, StoryObj } from '@storybook/react';
import { TestBadge } from '../TestBadge';
import { fn } from '@storybook/test';
import { OktaLoginButton } from '@waysnx/ui-security';

const meta = {
  title: 'Security/Social Login/OktaLoginButton',
  component: OktaLoginButton,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="Security" />
        <Story />
      </div>
    ),
  ],
  argTypes: {
    isLoading: { control: 'boolean', description: 'Loading state' },
    variant: { control: 'select', options: ['primary', 'outline', 'ghost'], description: 'Button style variant' },
  },
  args: {
    // Demo only. Applications supply their own server-verified provider.
    authenticate: async () => ({ success: true }),
    clientId: 'storybook',
    domain: 'example.org',
    onSuccess: fn(),
    onError: fn(),
  },
} satisfies Meta<typeof OktaLoginButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ProviderUnavailable: Story = {
  args: { authenticate: undefined },
};

export const Loading: Story = {
  args: { isLoading: true },
};

export const Outline: Story = {
  args: { variant: 'outline' },
};

export const Ghost: Story = {
  args: { variant: 'ghost' },
};

