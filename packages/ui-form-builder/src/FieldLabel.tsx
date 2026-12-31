import React, { useId } from 'react';
import { Input, Textarea, Select, Autocomplete } from '@waysnx/ui-core';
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
  const control = field.component;
  if (!field.useFormFieldLabel) return control;
  const label = <>{field.label}{field.required && <span className={requiredClass} aria-hidden="true">*</span>}</>;
  const native = control.type === Input || control.type === Textarea || control.type === Autocomplete;
  const select = control.type === Select;
  const customSelectLabel = select && control.props['aria-label'] !== field.label
    ? control.props['aria-label'] as string | undefined : undefined;
  const element = native || select ? React.cloneElement(control, {
    id,
    ...(select ? (showLabel && !customSelectLabel ? { 'aria-labelledby': id + '-label' }
      : { 'aria-label': customSelectLabel || field.label }) : {}),
  }) : control;
  return <>
    {showLabel && (native
      ? <label className={labelClass} htmlFor={id}>{label}</label>
      : <span className={labelClass} id={id + '-label'}>{label}</span>)}
    {element}
  </>;
}
