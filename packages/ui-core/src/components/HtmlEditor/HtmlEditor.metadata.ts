export default {
  purpose: "Enable users to create, format, and edit rich HTML content with a comprehensive, extensible toolbar and security-focused architecture.",

  description: "An enterprise-ready rich text editor supporting bold, italic, underline, strikethrough, inline code, code blocks with language selection, blockquotes, 6 heading levels, ordered/unordered lists, links with URL validation, images with custom media picker integration, undo/redo, and customizable formatting toolbar. Provides mandatory XSS protection through DOMPurify sanitization, paste content handling, secure link management with configurable URL schemes, and extension points for custom toolbar actions and media selection workflows.",

  functionalAreas: [
    "Data Entry",
    "Forms",
    "Communication",
    "Content Authoring",
    "Documentation",
    "Rich Media"
  ],

  userIntents: [
    "Write formatted content",
    "Create documents with rich styling",
    "Add images and media",
    "Format code blocks",
    "Create organized content with headings and lists",
    "Insert and manage links safely",
    "Extend editor with custom actions"
  ],

  exampleUseCases: [
    "Email Composer",
    "Blog Post Editor",
    "Website Content Editor",
    "Knowledge Base Article Creator",
    "Documentation Authoring",
    "Rich Text Form Field",
    "Comment with Formatting",
    "News Article Entry",
    "CMS Content Editor"
  ],

  useWhen: [
    "Users need to format text content with multiple formatting options.",
    "Rich text improves content quality and presentation.",
    "Visual editing simplifies document creation.",
    "HTML output is required from user input.",
    "Support for code blocks or media insertion is needed.",
    "Link management with security validation is required.",
    "Integrating custom toolbar actions or media pickers is needed."
  ],

  avoidWhen: [
    "Plain text input is sufficient.",
    "Real-time collaboration is a critical requirement.",
    "WYSIWYG editing is not necessary.",
    "Security and XSS prevention cannot be prioritized."
  ],

  relatedComponents: [
    "Textarea",
    "HtmlContent",
    "Input",
    "FileUpload",
    "Modal",
    "ConfirmDialog"
  ],

  security: [
    "Mandatory XSS protection via DOMPurify sanitization",
    "Configurable but secure URL validation for links and images",
    "Safe handling of pasted content from external sources",
    "Whitelist-based HTML tag and attribute filtering",
    "Dangerous schemes (javascript:, vbscript:, data:) always rejected",
    "Custom actions and integrations must respect sanitization boundaries",
    "Code blocks treated as plain text; never executed",
    "Safe link opening with noopener and noreferrer attributes"
  ]
};
