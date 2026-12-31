import React, { SelectHTMLAttributes, useState, useRef, useEffect, useId } from "react";
import "./Select.css";
import { getCachedOptions } from '../../utils/xrefCache';
import { useTranslation } from '@waysnx/ui-i18n';

export interface SelectOption {
  label: string;
  value: string | number;
}

export type SelectValue = string | number | Array<string | number>;

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'multiple' | 'onChange' | 'onError' | 'value'> {
  label?: string;
  options?: SelectOption[];
  multiple?: boolean;
  showSelectAll?: boolean;
  searchable?: boolean;
  placeholder?: string;
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  preserveValueType?: false;

  // Dynamic options fetching (x-xref pattern)
  fetchOptions?: (url: string) => Promise<any[]>;
  xrefUrl?: string;
  xrefIdProp?: string;
  xrefDisplayProp?: string;

  // Validation error
  error?: string;

  // Loading and error states
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: Error) => void;
  testId?: string;
}

export interface TypedSelectProps extends Omit<SelectProps, 'preserveValueType' | 'value' | 'onChange'> {
  preserveValueType: true;
  value?: SelectValue;
  onChange?: (value: SelectValue) => void;
}

export function Select(props: SelectProps | TypedSelectProps) {
  const {
    label,
    options: propOptions,
    multiple,
    showSelectAll,
    searchable = false,
    placeholder,
    value,
    fetchOptions,
    xrefUrl,
    xrefIdProp,
    xrefDisplayProp,
    onLoadStart,
    onLoadEnd,
    onError,
    error,
    testId,
  } = props;
  const disabled = Boolean(props.disabled);
  const [options, setOptions] = useState<SelectOption[]>(propOptions || []);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const [selectedValues, setSelectedValues] = useState<Array<string | number>>(
    Array.isArray(value) ? value : value !== undefined && value !== '' ? [value] : []
  );

  useEffect(() => {
    const nextValues = Array.isArray(value) ? value : value !== undefined && value !== '' ? [value] : [];
    setSelectedValues((previousValues) => {
      if (previousValues.length === nextValues.length && previousValues.every((previous, index) => previous === nextValues[index])) {
        return previousValues;
      }
      return nextValues;
    });
  }, [value]);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const r = props as SelectProps;
  const selectId = r.id || `wx-select-${reactId}`;

  const emitChange = (nextValue: SelectValue) => {
    if (props.preserveValueType) {
      props.onChange?.(nextValue);
    } else {
      props.onChange?.(
        Array.isArray(nextValue)
          ? nextValue.map(String)
          : String(nextValue)
      );
    }
  };

  const matchesValue = (left: unknown, right: unknown) =>
    props.preserveValueType
      ? left === right
      : String(left) === String(right);

  // Fetch options dynamically if xref properties are provided
  useEffect(() => {
    if (fetchOptions && xrefUrl && xrefIdProp && xrefDisplayProp) {
      const loadOptions = async () => {
        try {
          setLoading(true);
          onLoadStart?.();
          const data = await getCachedOptions(xrefUrl, fetchOptions);
          const mappedOptions: SelectOption[] = (Array.isArray(data) ? data : (data as any).data || []).map((item: any) => ({
            value: item[xrefIdProp],
            label: item[xrefDisplayProp],
          }));
          setOptions(mappedOptions);
          onLoadEnd?.();
        } catch (err) {
          console.error('Failed to fetch options:', err);
          onError?.(err as Error);
        } finally {
          setLoading(false);
        }
      };
      loadOptions();
    } else if (propOptions) {
      setOptions(propOptions);
    }
  }, [fetchOptions, xrefUrl, xrefIdProp, xrefDisplayProp, propOptions]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      setSearchTerm('');
      setFocusedIndex(-1);
    }
  }, [disabled]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchable && searchRef.current) {
      searchRef.current.focus();
    }
  }, [isOpen, searchable]);

  const filteredOptions = searchTerm
    ? options.filter((o) => o.label.toLowerCase().includes(searchTerm.toLowerCase()))
    : options;

  const handleSingleSelect = (optionValue: string | number) => {
    if (disabled || loading) return;
    emitChange(optionValue);
    setIsOpen(false);
    setSearchTerm('');
    setFocusedIndex(-1);
    triggerRef.current?.focus();
  };

  const handleCheckboxChange = (optionValue: string | number) => {
    if (disabled || loading) return;
    const hasValue = selectedValues.some((value) => matchesValue(value, optionValue));
    const newValues = hasValue
      ? selectedValues.filter((value) => !matchesValue(value, optionValue))
      : [...selectedValues, optionValue];
    setSelectedValues(newValues);
    emitChange(newValues);
  };

  const handleSelectAll = () => {
    if (disabled || loading) return;
    const allValues = options.map((o: SelectOption) => o.value);
    const newValues = selectedValues.length === options.length ? [] : allValues;
    setSelectedValues(newValues);
    emitChange(newValues);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).matches('input[type="checkbox"]') && !['Escape', 'Tab'].includes(e.key)) return;
    if (disabled || loading) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
      }
      return;
    }

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
      }
      return;
    }
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
        triggerRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : prev));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (focusedIndex >= 0 && filteredOptions[focusedIndex]) {
          if (multiple) {
            handleCheckboxChange(filteredOptions[focusedIndex].value);
          } else {
            handleSingleSelect(filteredOptions[focusedIndex].value);
          }
        }
        break;
      case 'Tab':
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
        if (e.target !== triggerRef.current) triggerRef.current?.focus();
        break;
    }
  };

  const getDisplayText = () => {
    if (selectedValues.length === 0) return placeholder ?? t('select.placeholder');
    if (selectedValues.length === options.length) return t('select.selectAll');
    return `${selectedValues.length} selected`;
  };

  const getSingleDisplayText = () => {
    if (value === undefined || value === null || value === '') return placeholder ?? t('select.placeholder');
    const found = options.find((o: SelectOption) => matchesValue(o.value, value));
    return found ? found.label : placeholder ?? t('select.placeholder');
  };

  const triggerAriaExpanded = isOpen && !disabled && !loading;
  const triggerTabIndex = disabled ? -1 : 0;

  // Single select -- custom dropdown (non-searchable)
  if (!multiple && !searchable) {
    return (
      <div className={`wx-select-wrapper${error ? ' wx-select-error' : ''}`} ref={wrapperRef} data-testid={testId} onKeyDown={handleKeyDown}>
        {label && <label htmlFor={selectId}>{label}</label>}
        <div
          ref={triggerRef}
          id={selectId}
          className={`wx-select-multi ${loading ? 'wx-select-loading' : ''} ${disabled ? 'wx-select-disabled' : ''}`}
          onClick={() => {
            if (!loading && !disabled) {
              setIsOpen(!isOpen);
            }
          }}
          aria-activedescendant={isOpen && focusedIndex >= 0 && options[focusedIndex] ? `${selectId}-option-${focusedIndex}` : undefined}
          role="combobox"
          aria-label={r['aria-label'] || label}
          aria-labelledby={r['aria-labelledby']}
          aria-describedby={r['aria-describedby']}
          aria-disabled={disabled || loading}
          aria-expanded={triggerAriaExpanded}
          aria-haspopup="listbox"
          aria-controls={`${selectId}-listbox`}
          tabIndex={triggerTabIndex}
        >
          <span>{loading ? t('general.loading') : getSingleDisplayText()}</span>
          <span className="wx-select-arrow" aria-hidden="true" />
        </div>
        {isOpen && !loading && !disabled && (
          <div className="wx-select-dropdown" id={`${selectId}-listbox`} role="listbox">
            {options.length === 0 && (
              <div className="wx-select-no-options">{t('select.noOptions')}</div>
            )}
            {options.map((option: SelectOption, index: number) => (
              <div
                key={`${typeof option.value}:${String(option.value)}`}
                id={`${selectId}-option-${index}`}
                className={`wx-select-option ${matchesValue(option.value, value) ? 'wx-select-option--selected' : ''} ${index === focusedIndex ? 'wx-select-option--focused' : ''}`}
                onClick={() => handleSingleSelect(option.value)}
                role="option"
                aria-selected={matchesValue(option.value, value)}
              >
                <span>{option.label}</span>
              </div>
            ))}
          </div>
        )}
        {error && <div className="wx-select-error-text" role="alert">{error}</div>}
      </div>
    );
  }

  // Single select -- searchable custom dropdown
  if (!multiple && searchable) {
    return (
      <div className={`wx-select-wrapper${error ? ' wx-select-error' : ''}`} ref={wrapperRef} data-testid={testId} onKeyDown={handleKeyDown}>
        {label && <label htmlFor={selectId}>{label}</label>}
        <div
          ref={triggerRef}
          id={selectId}
          className={`wx-select-multi ${loading ? 'wx-select-loading' : ''} ${disabled ? 'wx-select-disabled' : ''}`}
          onClick={() => {
            if (!loading && !disabled) {
              setIsOpen(!isOpen);
            }
          }}
          aria-activedescendant={isOpen && focusedIndex >= 0 && filteredOptions[focusedIndex] ? `${selectId}-option-${focusedIndex}` : undefined}
          role="combobox"
          aria-label={r['aria-label'] || label}
          aria-labelledby={r['aria-labelledby']}
          aria-describedby={r['aria-describedby']}
          aria-disabled={disabled || loading}
          aria-expanded={triggerAriaExpanded}
          aria-haspopup="listbox"
          aria-controls={`${selectId}-listbox`}
          tabIndex={triggerTabIndex}
        >
          <span>{loading ? t('general.loading') : getSingleDisplayText()}</span>
          <span className="wx-select-arrow" aria-hidden="true" />
        </div>
        {isOpen && !loading && !disabled && (
          <div className="wx-select-dropdown" id={`${selectId}-listbox`} role="listbox">
            <div className="wx-select-search">
              <input
                ref={searchRef}
                type="text"
                className="wx-select-search-input"
                placeholder={t('select.search')}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setFocusedIndex(0); }}
                aria-controls={`${selectId}-listbox`}
                aria-activedescendant={focusedIndex >= 0 && filteredOptions[focusedIndex] ? `${selectId}-option-${focusedIndex}` : undefined}
                onClick={(e) => e.stopPropagation()}
                aria-label={t('select.search')}
              />
            </div>
            {filteredOptions.length === 0 && (
              <div className="wx-select-no-options">No matches found</div>
            )}
            {filteredOptions.map((option: SelectOption, index: number) => (
              <div
                key={`${typeof option.value}:${String(option.value)}`}
                id={`${selectId}-option-${index}`}
                className={`wx-select-option ${matchesValue(option.value, value) ? 'wx-select-option--selected' : ''} ${index === focusedIndex ? 'wx-select-option--focused' : ''}`}
                onClick={() => handleSingleSelect(option.value)}
                role="option"
                aria-selected={matchesValue(option.value, value)}
              >
                <span>{option.label}</span>
              </div>
            ))}
          </div>
        )}
        {error && <div className="wx-select-error-text" role="alert">{error}</div>}
      </div>
    );
  }

  // Multi select
  return (
    <div className={`wx-select-wrapper${error ? ' wx-select-error' : ''}`} ref={wrapperRef} data-testid={testId} onKeyDown={handleKeyDown}>
      {label && <label htmlFor={selectId}>{label}</label>}
      <div
        ref={triggerRef}
        id={selectId}
        className={`wx-select-multi ${loading ? 'wx-select-loading' : ''} ${disabled ? 'wx-select-disabled' : ''}`}
        onClick={() => {
          if (!loading && !disabled) {
            setIsOpen(!isOpen);
          }
        }}
        aria-activedescendant={isOpen && focusedIndex >= 0 && filteredOptions[focusedIndex] ? `${selectId}-option-${focusedIndex}` : undefined}
        role="combobox"
        aria-label={r['aria-label'] || label}
        aria-labelledby={r['aria-labelledby']}
        aria-describedby={r['aria-describedby']}
        aria-disabled={disabled || loading}
        aria-expanded={triggerAriaExpanded}
        aria-haspopup="listbox"
        aria-controls={`${selectId}-listbox`}
        tabIndex={triggerTabIndex}
      >
        <span>{loading ? t('general.loading') : getDisplayText()}</span>
        <span className="wx-select-arrow" aria-hidden="true" />
      </div>
      {isOpen && !loading && !disabled && (
        <div className="wx-select-dropdown" id={`${selectId}-listbox`} role="listbox" aria-multiselectable="true">
          {searchable && (
            <div className="wx-select-search">
              <input
                ref={searchRef}
                type="text"
                className="wx-select-search-input"
                placeholder={t('select.search')}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setFocusedIndex(0); }}
                aria-controls={`${selectId}-listbox`}
                aria-activedescendant={focusedIndex >= 0 && filteredOptions[focusedIndex] ? `${selectId}-option-${focusedIndex}` : undefined}
                onClick={(e) => e.stopPropagation()}
                aria-label={t('select.search')}
              />
            </div>
          )}
          {showSelectAll && !searchTerm && filteredOptions.length > 0 && (
            <label className="wx-select-option wx-select-all-option">
              <input
                type="checkbox"
                checked={selectedValues.length === options.length}
                onChange={handleSelectAll}
                disabled={disabled || loading}
                aria-label="Select all options"
              />
              <span>{t('select.selectAll')}</span>
            </label>
          )}
          {filteredOptions.length === 0 && (
            <div className="wx-select-no-options">{t('select.noOptions')}</div>
          )}
          {filteredOptions.map((option: SelectOption, index: number) => (
            <label id={`${selectId}-option-${index}`} role="option"
              aria-selected={selectedValues.some(value => matchesValue(value, option.value))}
              key={`${typeof option.value}:${String(option.value)}`} className={`wx-select-option ${index === focusedIndex ? 'wx-select-option--focused' : ''}`}>
              <input
                type="checkbox"
                checked={selectedValues.some((value) => matchesValue(value, option.value))}
                onChange={() => handleCheckboxChange(option.value)}
                disabled={disabled || loading}
                tabIndex={-1}
                aria-label={option.label}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}
      {error && <div className="wx-select-error-text" role="alert">{error}</div>}
    </div>
  );
}
