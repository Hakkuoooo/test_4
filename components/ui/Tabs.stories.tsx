import type { Meta, StoryObj } from '@storybook/react';
import { Tabs } from './Tabs';

const meta: Meta<typeof Tabs> = {
  title: 'UI/Tabs',
  component: Tabs,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Tabs>;

export const Basic: Story = {
  args: {
    tabs: [
      { id: 'overview', label: 'Overview', content: <p className="text-sm">Overview content</p> },
      { id: 'activity', label: 'Activity', content: <p className="text-sm">Activity feed</p> },
      { id: 'settings', label: 'Settings', content: <p className="text-sm">Settings panel</p> },
    ],
  },
};
