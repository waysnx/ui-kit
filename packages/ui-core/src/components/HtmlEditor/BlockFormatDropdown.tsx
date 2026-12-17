import React, { useState, useRef, useEffect } from 'react';

interface BlockFormatOption {
  value: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  label: string;
}

export interface BlockFormatDropdownProps {
  disabled?: boolean;
  value: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  onChange: (format: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') => void;
  title?: string;
  ariaLabel?: string;
}

const FORMAT_OPTIONS: BlockFormatOption[] = [
  { value: 'p', label: 'Paragraph' },
  { value: 'h1', label: 'Heading 1' },
  { value: 'h2', label: 'Heading 2' },
  { value: 'h3', label: 'Heading 3' },
  { value: 'h4', label: 'Heading 4' },
  { value: 'h5', label: 'Heading 5' },
  { value: 'h6', label: 'Heading 6' },
];

/**
 * Minimal block format dropdown for HtmlEditor toolbar.
 * Integrates into the toolbar as a simple select-like component with aria support.
 */
export function BlockFormatDropdown({
  disabled,
  value,
  onChange,
  title = 'Block format',
  ariaLabel = 'Block format',
}: BlockFormatDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const currentOption = FORMAT_OPTIONS.find((opt) => opt.value === value) || FORMAT_OPTIONS[0];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleSelect = (format: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') => {
    onChange(format);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(!isOpen);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'ArrowDown' && isOpen) {
      e.preventDefault();
      const firstOption = containerRef.current?.querySelector('[role="option"]') as HTMLElement;
      firstOption?.focus();
    }
  };

  return (
    <div ref={containerRef} className="wx-htmleditor-block-format-dropdown">
      <button
        ref={triggerRef}
        type="button"
        className="wx-htmleditor-block-format-trigger"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        title={title}
      >
        <span className="wx-htmleditor-block-format-label">{currentOption.label}</span>
        <svg
          className="wx-htmleditor-block-format-chevron"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div className="wx-htmleditor-block-format-menu" role="listbox">
          {FORMAT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              className={`wx-htmleditor-block-format-option ${value === option.value ? 'active' : ''}`}
              onClick={() => handleSelect(option.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSelect(option.value);
                }
              }}
              aria-selected={value === option.value}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
