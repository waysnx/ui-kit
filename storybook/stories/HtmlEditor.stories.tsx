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
    minHeight: {
      control: 'number',
      description: 'Minimum editor height in pixels',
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

export const MinimalUsage: Story = {
  render: () => {
    const [html, setHtml] = useState('');
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Minimal controlled component:</strong> HtmlEditor with only essential props.
        </p>
        <HtmlEditor
          label="Content"
          value={html}
          onChange={setHtml}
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
    const [html, setHtml] = useState('<h1>Heading 1</h1><h2>Heading 2</h2><p>Paragraph with <strong>bold</strong> and <em>italic</em> text.</p>');
    return (
      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <HtmlEditor
            label="Formatted Content"
            value={html}
            onChange={setHtml}
            toolbar={['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'bold', 'italic', 'underline', 'strikethrough']}
            minHeight={300}
          />
        </div>
        <div style={{ flex: 1, fontSize: '12px', color: '#666', border: '1px solid #ccc', padding: '12px', borderRadius: '4px', overflow: 'auto' }}>
          <strong>HTML Output:</strong>
          <pre style={{ marginTop: '8px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {html}
          </pre>
        </div>
      </div>
    );
  },
};

export const CodeBlocksAndInlineCode: Story = {
  render: () => {
    const [html, setHtml] = useState('<p>Use <code>const x = 5;</code> for inline code.</p><pre><code data-language="javascript">function hello() {\n  console.log("Hello!");\n}</code></pre>');
    return (
      <HtmlEditor
        label="Code Content"
        value={html}
        onChange={setHtml}
        toolbar={['code', 'codeBlock', 'bold', 'italic']}
        codeBlockConfig={{
          languages: ['javascript', 'python', 'html', 'css', 'json', 'typescript', 'rust'],
          defaultLanguage: 'javascript',
        }}
        minHeight={300}
        hint="Click 'Code Block' to open the language selection dialog"
      />
    );
  },
};

export const BlockFormatAndClearing: Story = {
  render: () => {
    const [html, setHtml] = useState(
      '<h1>Heading 1 Example</h1><h2>Heading 2 Example</h2><p>Paragraph with <strong>bold</strong>, <em>italic</em>, and <u>underlined</u> text.</p><blockquote>This is a blockquote with <strong>formatted</strong> content.</blockquote>'
    );
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Instructions:</strong> Use the block-format dropdown (shows current format) to change paragraph and heading levels. Select formatted text and click "Clear Formatting" to remove all formatting while preserving text.
        </p>
        <HtmlEditor
          label="Block Format and Clearing Demo"
          value={html}
          onChange={setHtml}
          toolbar={['h1', 'h2', 'h3', 'p', 'bold', 'italic', 'underline', 'strikethrough', 'divider', 'clearFormat']}
          minHeight={300}
          hint="The first button is the block-format dropdown. Select text with formatting and click Clear Formatting to remove it."
        />
      </div>
    );
  },
};

export const LinksAndImages: Story = {
  render: () => {
    const [html, setHtml] = useState('<p><a href="https://example.com">Learn more</a></p>');
    return (
      <HtmlEditor
        label="Links and Media"
        value={html}
        onChange={setHtml}
        toolbar={['link', 'image', 'bold', 'italic']}
        supportedLinkSchemes={['http', 'https', 'mailto', 'anchor', 'relative']}
        onLinkInsert={(selection, callback) => {
          // The HtmlEditor now shows a built-in dialog for link creation
          // This callback can still be used for custom behavior if needed
          const url = prompt('Enter URL:', selection.url || 'https://');
          const text = prompt('Link text:', selection.text || '');
          if (url && text) {
            callback({
              url,
              text,
              openInNewTab: confirm('Open in new tab?'),
            });
          }
        }}
        onImageInsert={(callback) => {
          // The HtmlEditor now shows a built-in dialog for image insertion
          // This callback can still be used for custom media pickers
          const src = prompt('Image URL:');
          const alt = prompt('Alt text (accessibility):');
          if (src) {
            callback({
              src,
              alt,
              caption: prompt('Caption (optional):') || undefined,
            });
          }
        }}
        minHeight={300}
        hint="Click 'Insert Link' or 'Insert Image' to open the built-in dialogs"
      />
    );
  },
};

export const BuiltInLinkAndImageDialogs: Story = {
  render: () => {
    const [html, setHtml] = useState(
      '<h3>Try the Built-in Dialogs</h3><p>Click the Link or Image buttons below to see the built-in dialogs with no custom configuration.</p>'
    );
    return (
      <div>
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
          <strong>Instructions:</strong> Click the Link button to insert a link with built-in URL/text dialog. Click the Image button to insert an image with preview, alt text, and caption.
        </p>
        <HtmlEditor
          label="Built-in Dialogs Demo"
          value={html}
          onChange={setHtml}
          toolbar={['link', 'image', 'bold', 'italic', 'undo', 'redo']}
          minHeight={300}
          hint="Both link and image dialogs appear automatically without custom callbacks"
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
        minHeight={300}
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
        minHeight={300}
      />
    );
  },
};

export const InteractivePreview: Story = {
  render: () => {
    const [html, setHtml] = useState(
      '<h2>Welcome to the Rich Text Editor</h2><p>This editor supports:</p><ul><li>Text formatting</li><li>Lists</li><li>Links</li><li>Code blocks</li><li>And more!</li></ul>'
    );

    return (
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 400px', minWidth: '300px' }}>
          <h3>Editor</h3>
          <HtmlEditor
            label="Content"
            value={html}
            onChange={setHtml}
            toolbar={[
              'bold',
              'italic',
              'underline',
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
              'link',
              'divider',
              'undo',
              'redo',
            ]}
            minHeight={300}
          />
        </div>
        <div style={{ flex: '1 1 400px', minWidth: '300px' }}>
          <h3>Preview</h3>
          <div
            style={{
              border: '1px solid #ddd',
              borderRadius: '4px',
              padding: '12px',
              minHeight: '300px',
              backgroundColor: '#fff',
              lineHeight: '1.6',
            }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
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
          minHeight={150}
        />
      </div>
    );
  },
};
