import React, { useId } from 'react';
import './Radio.css';
import { useXrefOptions, sameOptionValue } from '../../utils/useXrefOptions';
import { useTranslation } from '@waysnx/ui-i18n';

export interface RadioOption {
  label: string;
  value: string | number;
}

export interface RadioProps {
  label?: string;
  name: string;
  options?: RadioOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  disabled?: boolean;
  columns?: number;
  ariaDescribedBy?: string;
  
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

export function Radio({
  label,
  name,
  options: propOptions,
  value,
  onChange,
  disabled = false,
  columns,
  ariaDescribedBy,
  fetchOptions,
  xrefUrl,
  xrefIdProp,
  xrefDisplayProp,
  onLoadStart,
  onLoadEnd,
  onError,
  error,
  testId,
}: RadioProps) {
  const { t } = useTranslation();
  const id = useId();
  const errorId = id + "-error";
  const description = [ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;

  const { options, loading } = useXrefOptions<RadioOption>(propOptions, {
    fetchOptions, xrefUrl, xrefIdProp, xrefDisplayProp, onLoadStart, onLoadEnd, onError,
  }, (item, id, display) => ({ value: item[id], label: String(item[display] ?? '') }));

  const handleChange = (optionValue: string | number) => {
    if (!disabled) {
      onChange?.(optionValue);
    }
  };

  return (
    <fieldset aria-label={label ? undefined : name} aria-describedby={description} className={`wx-radio-group${error ? ' wx-radio-group-error' : ''}`} data-testid={testId} style={columns ? { display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, flexDirection: undefined } : undefined}>
      {label && (
        <legend className="wx-radio-group-label" style={columns ? { gridColumn: '1 / -1' } : undefined}>
          {label}
        </legend>
      )}
      
      {loading && <div className="wx-radio-loading">{t('select.loadingOptions')}</div>}
      
      {!loading && options.length === 0 && (
        <div className="wx-radio-no-options">{t('select.noOptions')}</div>
      )}
      
      {!loading && options.map((option) => (
        <label key={option.value} className={`wx-radio-wrapper ${disabled ? 'wx-radio-disabled' : ''}`}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value !== undefined && sameOptionValue(value, option.value)}
            onChange={() => handleChange(option.value)}
            disabled={disabled}
            className="wx-radio"
            aria-describedby={description} aria-invalid={!!error}
          />
          <span className="wx-radio-label">{option.label}</span>
        </label>
      ))}
      {error && <div className="wx-radio-error-text" id={errorId} role="alert">{error}</div>}
    </fieldset>
  );
}
