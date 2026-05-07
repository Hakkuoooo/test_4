import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from './Badge';

const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const Neutral: Story = { args: { children: 'Draft', tone: 'neutral' } };
export const Success: Story = { args: { children: 'Live', tone: 'success' } };
export const Warning: Story = { args: { children: 'Review', tone: 'warning' } };
export const Danger: Story = { args: { children: 'Blocked', tone: 'danger' } };
export const Info: Story = { args: { children: 'Beta', tone: 'info' } };
