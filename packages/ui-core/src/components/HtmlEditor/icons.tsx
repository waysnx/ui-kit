import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
}

const SVG = ({ viewBox, children, className, size = 20, strokeWidth = 2 }: any) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const BoldIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
    <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
  </SVG>
);

export const ItalicIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <line x1="19" y1="4" x2="10" y2="4" />
    <line x1="14" y1="20" x2="5" y2="20" />
    <line x1="15" y1="4" x2="9" y2="20" />
  </SVG>
);

export const UnderlineIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3" />
    <line x1="4" y1="21" x2="20" y2="21" />
  </SVG>
);

export const StrikethroughIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <line x1="3" y1="12" x2="21" y2="12" />
    <path d="M6 9h12" />
    <path d="M6 15h12" />
  </SVG>
);

export const CodeIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </SVG>
);

export const CodeBlockIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <path d="M9 9l-3 3 3 3m6-6l3 3-3 3" />
  </SVG>
);

export const BlockquoteIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </SVG>
);

export const BulletListIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <line x1="9" y1="6" x2="20" y2="6" />
    <line x1="9" y1="12" x2="20" y2="12" />
    <line x1="9" y1="18" x2="20" y2="18" />
    <line x1="5" y1="6" x2="5" y2="6.01" />
    <line x1="5" y1="12" x2="5" y2="12.01" />
    <line x1="5" y1="18" x2="5" y2="18.01" />
  </SVG>
);

export const NumberedListIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <line x1="10" y1="6" x2="21" y2="6" />
    <line x1="10" y1="12" x2="21" y2="12" />
    <line x1="10" y1="18" x2="21" y2="18" />
    <path d="M4 6h1v4" />
    <path d="M4 10h2" />
    <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
  </SVG>
);

export const LinkIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </SVG>
);

export const ImageIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </SVG>
);

export const UndoIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
  </SVG>
);

export const RedoIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M21 7v6h-6" />
    <path d="M3 17a9 9 0 019-9 9 9 0 016 2.3l3 2.7" />
  </SVG>
);

export const ClearFormatIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <path d="M3 6h18" />
    <path d="M8 6v12" />
    <path d="M16 6v12" />
  </SVG>
);

export const HtmlSourceIcon = (props: IconProps) => (
  <SVG viewBox="0 0 24 24" {...props}>
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
    <line x1="6" y1="6" x2="6" y2="18" />
    <line x1="18" y1="6" x2="18" y2="18" />
  </SVG>
);
