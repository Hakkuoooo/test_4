import type { Meta, StoryObj } from '@storybook/react';
import { Input } from './Input';

const meta: Meta<typeof Input> = {
  title: 'UI/Input',
  component: Input,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Input>;

export const Default: Story = { args: { label: 'Email', placeholder: 'you@example.com' } };
export const WithHint: Story = { args: { label: 'Password', hint: 'Minimum 12 characters', type: 'password' } };
export const WithError: Story = { args: { label: 'Workspace', error: 'This name is taken' } };
export const Disabled: Story = { args: { label: 'API key', disabled: true, value: 'sk_••••' } };
