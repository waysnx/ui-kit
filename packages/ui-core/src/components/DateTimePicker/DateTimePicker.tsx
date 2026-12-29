import React from 'react';
import ReactDatePicker from '../LazyCalendar';
import 'react-datepicker/dist/react-datepicker.css';
import './DateTimePicker.css';
import { warn } from '../../dev';
import { useTranslation } from '@waysnx/ui-i18n';

export interface DateTimePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  dateFormat?: string;
  timeIntervals?: number;
  id?: string;
  className?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  testId?: string;
}

// Keep date tokens and quoted text (e.g. 'at') out of the time list.
function getTimeFormat(dateFormat: string) {
  const pattern = dateFormat.replace(/'[^']*'/g, ' ');
  return pattern.match(/(?:HH?|hh?|kk?|KK?)(?:[:.]?mm?)(?:[:.]ss?)?(?:\s*[aAbB]+)?|p+/)?.[0];
}

export function DateTimePicker({
  value,
  onChange,
  label,
  placeholder,
  error,
  hint,
  disabled = false,
  minDate,
  maxDate,
  dateFormat = 'MM/dd/yyyy h:mm aa',
  timeIntervals = 15,
  id,
  className,
  ariaLabel,
  ariaDescribedBy,
  testId,
}: DateTimePickerProps) {
  const { t } = useTranslation();
  warn(Boolean(label || ariaLabel), 'DateTimePicker needs label');

  const reactId = React.useId();
  const generatedId = id || `wx-datetimepicker-${reactId}`;
  
  // Build aria-describedby with error and hint
  const descriptionIds = [];
  if (error) descriptionIds.push(`${generatedId}-error`);
  if (hint && !error) descriptionIds.push(`${generatedId}-hint`);
  if (ariaDescribedBy) descriptionIds.push(ariaDescribedBy);
  const finalAriaDescribedBy = descriptionIds.length > 0 ? descriptionIds.join(' ') : undefined;

  return (
    <div className="wx-datetimepicker-wrapper" data-testid={testId}>
      {label && <label htmlFor={generatedId} className="wx-datetimepicker-label">{label}</label>}
      
      <div className="wx-datetimepicker-input-wrapper">
        <ReactDatePicker
          id={generatedId}
          selected={value}
          onChange={onChange}
          placeholderText={placeholder || t('datePicker.selectDate')}
          disabled={disabled}
          minDate={minDate}
          maxDate={maxDate}
          dateFormat={dateFormat}
          timeFormat={getTimeFormat(dateFormat)}
          showTimeSelect
          timeIntervals={timeIntervals}
          className={`wx-datetimepicker-input ${error ? 'wx-datetimepicker-input-error' : ''} ${className || ''}`}
          popperPlacement="bottom-start"
          wrapperClassName="wx-datetimepicker-react-wrapper"
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          {...{
            'aria-label': ariaLabel || label,
            'aria-invalid': !!error,
            'aria-describedby': finalAriaDescribedBy,
          } as any}
        />
        <svg className="wx-datetimepicker-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
          <circle cx="12" cy="15" r="2"/>
        </svg>
      </div>

      {hint && !error && <div className="wx-datetimepicker-hint" id={`${generatedId}-hint`}>{hint}</div>}
      {error && <div className="wx-datetimepicker-error-text" id={`${generatedId}-error`} role="alert">{error}</div>}
    </div>
  );
}
