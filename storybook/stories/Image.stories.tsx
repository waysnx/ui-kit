import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Image } from '@waysnx/ui-core';

function sample(label: string, color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180">
    <rect width="100%" height="100%" fill="${color}"/>
    <text x="50%" y="55%" text-anchor="middle" font-family="sans-serif" font-size="24" fill="white">${label}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const meta = {
  title: 'Components/Image',
  component: Image,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    src: sample('Ocean', '#03698c'),
    alt: 'Ocean',
    caption: 'Ocean',
    width: 320,
    height: 180,
    fit: 'cover',
    rounded: true,
    fallback: sample('Image unavailable', '#475569'),
  },
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const forest = sample('Forest', '#166534');

export const DynamicSource: Story = {
  render: function Preview(args) {
    const [selection, setSelection] = useState(0);
    const records = [
      { name: 'Ocean', src: args.src },
      { name: 'Forest', src: forest },
      { name: 'Forest (same URL)', src: forest },
      { name: 'Broken image', src: 'data:image/png,invalid' },
    ];
    const selected = records[selection];
    return (
      <div>
        <label>
          Selection{' '}
          <select value={selection} onChange={event => setSelection(Number(event.target.value))}>
            {records.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
          </select>
        </label>
        <Image {...args} src={selected.src} alt={selected.name} caption={selected.name} />
      </div>
    );
  },
};
