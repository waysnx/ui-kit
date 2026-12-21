export default {
  purpose: "Display a contextual message that requires user attention, with optional automatic dismissal and close button.",

  description: "A container for communicating important information with semantic styling that indicates the message severity. Supports multiple severity levels (info, success, warning, error) with decorative icons, manual dismissal via close button, and automatic dismissal after a configured duration. Commonly used for feedback, status updates, validation errors, and system notifications.",

  functionalAreas: [
    "Feedback",
    "Communication",
    "Notifications"
  ],

  userIntents: [
    "Understand system status or messages",
    "Receive validation feedback",
    "View error or warning information",
    "Acknowledge important updates",
    "Dismiss alerts manually or automatically"
  ],

  exampleUseCases: [
    "Form Validation Error",
    "Success Confirmation",
    "System Warning",
    "Information Notice",
    "API Error Message",
    "Status Update",
    "Data Warning",
    "Deprecation Notice",
    "Auto-dismissing Notifications",
    "Persistent Alerts"
  ],

  useWhen: [
    "Use this component when you need to display contextual information to the user.",
    "Use this component when the message requires the user's attention or acknowledgment.",
    "Use this component when you need to communicate different severity levels of messages.",
    "Use this component for temporary or contextual messages that may auto-dismiss.",
    "Use this component when users should be able to dismiss the message manually."
  ],

  avoidWhen: [
    "Avoid this component when the message requires user action (use Dialog or Modal instead).",
    "Avoid this component when the content should be presented as part of the normal page flow.",
    "Avoid this component when multiple complex interactions are needed.",
    "Avoid this component for critical system errors that block user workflow (use Modal instead).",
    "Avoid this component when dismissal should not be possible (use a simple text message instead)."
  ],

  relatedComponents: [
    "Toast",
    "Modal",
    "ConfirmDialog",
    "EmptyState",
    "Badge"
  ]
};
