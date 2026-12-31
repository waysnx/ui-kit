import React, { useId } from 'react';
import {
  Input, Textarea, Select, Autocomplete, Checkbox, Radio, Switch, DatePicker,
  DateRangePicker, DateTimePicker, TimePicker, HtmlEditor, Currency, Slider, FileUpload,
} from '@waysnx/ui-core';
import type { FormFieldConfig } from './types';

/** Connect visible labels to controls while keeping IDs unique across forms and rows. */
export function FieldLabel({ field, showLabel = true, labelClass = 'wx-df-label',
  requiredClass = 'wx-df-required' }: {
  field: FormFieldConfig;
  showLabel?: boolean;
  labelClass?: string;
  requiredClass?: string;
}) {
  const id = 'wx-df-' + useId();
  const control = field.component as React.ReactElement<{
    id?: string; 'aria-label'?: string; 'aria-labelledby'?: string; 'aria-describedby'?: string;
    ariaDescribedBy?: string;
  }>;
  const label = <>{field.label}{field.required && <span className={requiredClass} aria-hidden="true">*</span>}</>;
  const output = control.type === 'output';
  const native = control.type === Input || control.type === Textarea || control.type === Autocomplete || output;
  const select = control.type === Select;
  const describedControl = ([Checkbox, Radio, Switch, DatePicker, DateRangePicker, DateTimePicker,
    TimePicker, HtmlEditor, Currency, Slider, FileUpload] as unknown[]).includes(control.type);
  const customSelectLabel = select && control.props['aria-label'] !== field.label
    ? control.props['aria-label'] as string | undefined : undefined;
  const describedBy = [control.props.ariaDescribedBy, control.props['aria-describedby'],
    field.description && id + '-description', field.error && id + '-error'].filter(Boolean).join(' ') || undefined;
  const element = native || select || describedControl ? React.cloneElement(control, {
    id,
    ...(select || output ? { 'aria-describedby': describedBy } : { ariaDescribedBy: describedBy }),
    ...(select ? (showLabel && !customSelectLabel ? { 'aria-labelledby': id + '-label' }
      : { 'aria-label': customSelectLabel || field.label }) : {}),
  }) : control;
  return <div data-wx-field={field.path || field.name}>
    {field.useFormFieldLabel && showLabel && (native
      ? <label className={labelClass} htmlFor={id}>{label}</label>
      : <span className={labelClass} id={id + '-label'}>{label}</span>)}
    {element}
    {field.description && <span className="wx-df-sr-only" id={id + '-description'}>{field.description}</span>}
    {field.error && <span className="wx-df-sr-only" id={id + '-error'}>{field.error}</span>}
  </div>;
}
