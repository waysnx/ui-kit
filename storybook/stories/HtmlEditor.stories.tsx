import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { HtmlEditor, type MediaPickerResult, type LinkResult } from '@waysnx/ui-core';
import { TestBadge } from './TestBadge';

const meta = {
  title: 'Components/HtmlEditor',
  component: HtmlEditor,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  argTypes: {
    placeholder: {
      control: 'text',
      description: 'Placeholder text when empty',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the editor',
    },
    readOnly: {
      control: 'boolean',
      description: 'Enable read-only mode',
    },
    height: {
      control: 'number',
      description: 'Fixed editor height in pixels (default: 300px)',
    },
    minHeight: {
      control: 'number',
      description: 'Minimum editor height in pixels (deprecated; use height)',
    },
  },
  decorators: [
    (Story) => (
      <div>
        <TestBadge componentName="HtmlEditor" />
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof HtmlEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [html, setHtml] = useState('');
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Default toolbar includes:</strong> Bold, Italic, Underline, Strikethrough • Paragraph and Headings (H1–H6) via block-format dropdown • Lists (Ordered/Unordered) and Blockquote • Inline Code and Code Block • Links and Images • Undo, Redo, Clear Formatting
        </p>
        <HtmlEditor
          label="Article Content"
          value={html}
          onChange={setHtml}
          placeholder="Start writing..."
          hint="All 15 standard formatting actions are available. Try bold, headings, lists, code, links, and images."
        />
      </div>
    );
  },
};

export const WithInitialContent: Story = {
  render: () => {
    const [html, setHtml] = useState('<h1>Welcome</h1><p>Start editing your content here...</p>');
    return (
      <HtmlEditor
        label="Article Content"
        value={html}
        onChange={setHtml}
        hint="This example shows the default toolbar with initial content pre-populated"
      />
    );
  },
};

export const CustomToolbar: Story = {
  render: () => {
    const [html, setHtml] = useState('');
    return (
      <HtmlEditor
        label="Article Content"
        value={html}
        onChange={setHtml}
        hint="This example demonstrates custom toolbar configuration—different from the component defaults"
        toolbar={[
          'bold',
          'italic',
          'underline',
          'strikethrough',
          'divider',
          'h1',
          'h2',
          'h3',
          'p',
          'divider',
          'ul',
          'ol',
          'blockquote',
          'divider',
          'code',
          'codeBlock',
          'divider',
          'link',
          'image',
          'divider',
          'undo',
          'redo',
          'clearFormat',
        ]}
      />
    );
  },
};

export const HeadingsAndFormatting: Story = {
  render: () => {
    const [html, setHtml] = useState('<h1>Heading 1</h1><h2>Heading 2</h2><p>Paragraph with <strong>bold</strong> and <em>italic</em> text.</p><blockquote>This is a blockquote with <strong>formatted</strong> content.</blockquote><p>Use <code>const x = 5;</code> for inline code.</p><pre><code data-language="javascript">function hello() {\n  console.log("Hello!");\n}</code></pre>');
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Instructions:</strong> Use the block-format dropdown to change paragraph and heading levels. Try inline and block code formatting. Select formatted text and click "Clear Formatting" to remove all formatting.
          <br />
          <strong>Toggle state:</strong> Move the caret into the <strong>bold</strong> or <em>italic</em> words (with the mouse or arrow keys) or select them. The Bold / Italic / Underline / Strikethrough buttons show as active and expose <code>aria-pressed="true"</code>; elsewhere they show <code>aria-pressed="false"</code>. Other toolbar buttons have no <code>aria-pressed</code>.
        </p>
        <div style={{ display: 'flex', gap: '20px' }}>
          <div style={{ flex: 1 }}>
            <HtmlEditor
              label="Formatted Content"
              value={html}
              onChange={setHtml}
              toolbar={['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'bold', 'italic', 'underline', 'strikethrough', 'code', 'codeBlock', 'divider', 'clearFormat']}
              codeBlockConfig={{
                languages: ['javascript', 'python', 'html', 'css', 'json', 'typescript', 'rust'],
                defaultLanguage: 'javascript',
              }}
            />
          </div>
          <div style={{ flex: 1, fontSize: '12px', color: '#666', border: '1px solid #ccc', padding: '12px', borderRadius: '4px', overflow: 'auto' }}>
            <strong>HTML Output:</strong>
            <pre style={{ marginTop: '8px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {html}
            </pre>
          </div>
        </div>
      </div>
    );
  },
};

export const LinksAndImages: Story = {
  render: () => {
    const [html, setHtml] = useState(
      '<h3>Links and Images</h3><p>Use the Link and Image buttons to insert content with built-in dialogs for URL/alt text and image preview.</p><p>Place the caret in <a href="https://example.com">this existing link</a> and click Link to edit or remove it.</p>'
    );
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Instructions:</strong> Click the Link button to insert a link. Click the Image button to insert an image with preview, alt text, and caption.
          <br />
          <strong>Keyboard:</strong> Each dialog is a modal (<code>role="dialog"</code>, <code>aria-modal="true"</code>, named by its title). Focus starts in the URL field, Tab / Shift+Tab stay inside the dialog, and Escape, Cancel, a backdrop click or a successful Insert/Update closes it and returns focus to the toolbar button that opened it. Submitting an empty or unsupported URL shows an announced error on the field.
        </p>
        <HtmlEditor
          label="Links and Media"
          value={html}
          onChange={setHtml}
          toolbar={['link', 'image', 'bold', 'italic', 'undo', 'redo']}
          supportedLinkSchemes={['http', 'https', 'mailto', 'anchor', 'relative']}
          height={300}
          hint="Built-in dialogs provide URL validation and image preview"
        />
      </div>
    );
  },
};

export const ReadOnlyMode: Story = {
  args: {
    label: 'Published Article',
    value: '<h2>Article Title</h2><p>This is a published article in read-only mode.</p><blockquote>An inspiring quote here</blockquote>',
    readOnly: true,
  },
};

export const DisabledState: Story = {
  args: {
    label: 'Disabled Editor',
    value: '<p>This editor is disabled</p>',
    disabled: true,
  },
};

export const WithValidation: Story = {
  render: () => {
    const [html, setHtml] = useState('');
    const [error, setError] = useState('');

    const handleChange = (value: string) => {
      setHtml(value);
      if (!value || value === '<p><br></p>') {
        setError('Content is required');
      } else {
        setError('');
      }
    };

    return (
      <HtmlEditor
        label="Article Content"
        value={html}
        onChange={handleChange}
        error={error}
        hint="Enter at least some content"
        toolbar={['bold', 'italic', 'link', 'h1', 'h2', 'ul', 'ol']}
        height={300}
      />
    );
  },
};

export const CustomToolbarActions: Story = {
  render: () => {
    const [html, setHtml] = useState('<p>Content with custom action</p>');

    return (
      <HtmlEditor
        label="Editor with Custom Actions"
        value={html}
        onChange={setHtml}
        toolbar={['bold', 'italic', 'link']}
        customActions={[
          {
            id: 'insert-lorem',
            label: '🔤',
            title: 'Insert Lorem Ipsum',
            onClick: (editor) => {
              const loremText = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
              const sel = window.getSelection();
              if (sel && sel.rangeCount > 0) {
                const range = sel.getRangeAt(0);
                const textNode = document.createTextNode(loremText);
                range.insertNode(textNode);
                editor.focus?.();
              }
            },
          },
        ]}
        height={300}
      />
    );
  },
};

export const SecurityDemo: Story = {
  render: () => {
    const dangerousHTML = '<p>Safe content</p><script>alert("This would be XSS")</script><p onclick="alert(\'Dangerous\')">Click me</p>';
    
    return (
      <div style={{ display: 'flex', gap: '20px', flexDirection: 'column' }}>
        <div>
          <h4>Dangerous Input (Sanitized):</h4>
          <code style={{ display: 'block', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '4px', marginBottom: '8px', fontSize: '12px', overflow: 'auto' }}>
            {dangerousHTML}
          </code>
        </div>
        <HtmlEditor
          label="Sanitized Output"
          value={dangerousHTML}
          toolbar={[]}
          readOnly={true}
          height={150}
        />
      </div>
    );
  },
};
