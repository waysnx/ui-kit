import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button, DatePicker, Select } from '@waysnx/ui-core';
import { Menu } from '@waysnx/ui-navigation';
import { Modal } from '@waysnx/ui-feedback';
import { Grid } from '@waysnx/ui-grid-builder';

const meta = { title: 'Components/ThemeReview', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Review() {
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string | string[]>('');
  const [date, setDate] = useState<Date | null>(null);
  return <>
    <div aria-label="Theme options">
      {(['light', 'dark', 'system'] as const).map(mode =>
        <button key={mode} type="button" aria-pressed={theme === mode} onClick={() => setTheme(mode)}>{mode}</button>)}
    </div>
    <section data-theme={theme} data-testid="theme-scope" style={{
      background: 'var(--wx-color-surface)', color: 'var(--wx-color-text)', padding: 20,
    }}>
      <Menu items={[{ id: 'home', label: 'Home' }, { id: 'reports', label: 'Reports' }]} />
      <Select label="Department" searchable value={value} onChange={setValue}
        options={[{ label: 'Finance', value: 'finance' }, { label: 'Support', value: 'support' }]} />
      <DatePicker label="Review date" value={date} onChange={setDate} />
      <Grid columns={[{ key: 'name', title: 'Name' }]} data={[{ id: '1', name: 'Ada' }]} showRowSelection />
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Modal title="Review dialog" open={open} onClose={() => setOpen(false)}>
        <Button onClick={() => setOpen(false)}>Done</Button>
      </Modal>
    </section>
  </>;
}
export const SharedThemes: Story = { render: () => <Review /> };
