export default {
  purpose: "Browse, search and select hierarchical data with optional node actions.",

  description: "Expandable hierarchy with tri-state checkboxes, single, multiple or display-only modes, controlled values, keyboard navigation, lazy loading and configurable actions. Node values must be unique within the tree.",

  functionalAreas: [
    "Visualization",
    "Selection",
    "Navigation"
  ],

  userIntents: [
    "Navigate hierarchical structures",
    "Select items in a hierarchy",
    "Explore tree-structured data",
    "Manage nested categories or groups"
  ],

  exampleUseCases: [
    "Organization Structure",
    "File System Browser",
    "Category Hierarchy",
    "Permission Matrix",
    "Navigation Menu",
    "Nested Settings"
  ],

  useWhen: [
    "Use this component when displaying hierarchical data with parent-child relationships.",
    "Use this component when users need to navigate and expand nested structures.",
    "Use this component when selecting across multiple hierarchy levels is needed.",
    "For controlled lazy leaf selection, change selectionResetKey with value on reset to discard pending branch checks.",
    "Use this component when visual representation of hierarchy improves comprehension."
  ],

  avoidWhen: [
    "Avoid this component for flat lists without hierarchy.",
    "Avoid this component when deep nesting makes navigation difficult.",
    "Avoid this component for very large hierarchies without filtering.",
    "Avoid this component on mobile devices with limited space."
  ],

  relatedComponents: [
    "Select",
    "Checkbox",
    "Radio"
  ]
};
