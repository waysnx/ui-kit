import React from 'react';
import {
  Input,
  Currency,
  Select,
  Checkbox,
  Radio,
  Switch,
  Textarea,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  TimePicker,
  Autocomplete,
  FileUpload,
  Hidden,
  Tree,
  Link,
  HtmlEditor,
  HtmlContent,
  Button,
  Slider,
  SpeechToTextTextarea,
  IFrame,
  Image,
} from '@waysnx/ui-core';
import type { FetchOptions, FieldRendererRegistry, FormFieldConfig, FormOption, JSONSchemaProperty, OptionValue } from './types';
import { FormArray } from './FormArray';
import { pickerDate } from './valueFormatting';

const EMPTY_OPTIONS: FormOption[] = [];
const EMPTY_AUTOCOMPLETE_OPTIONS: Array<{ label: string; value: string }> = [];
const EMPTY_VALUE_ARRAY: never[] = [];
const NO_LABELS = {};
const optionCache = new WeakMap<object, WeakMap<object, FormOption[]>>();
const autocompleteOptionCache = new WeakMap<object, Array<{ label: string; value: string }>>();
const translatedOptionsCache = new WeakMap<FormOption[], WeakMap<Record<string, string>, FormOption[]>>();

export function getFieldRenderer(name: string | undefined, renderers?: FieldRendererRegistry) {
  return name && renderers && Object.prototype.hasOwnProperty.call(renderers, name)
    ? renderers[name] : undefined;
}

function displayValue(value: unknown, property: JSONSchemaProperty): string {
  if (value == null || value === '') return '—';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '—' : value.toLocaleString();
  if (Array.isArray(value)) return value.map(item => displayValue(item, property.items || property)).join(', ') || '—';
  if (typeof value === 'object') {
    return Object.entries(value).map(([key, item]) => {
      const child = property.properties?.[key];
      return (child?.title || key) + ': ' + (child ? displayValue(item, child) : String(item ?? '—'));
    }).join(', ') || '—';
  }
  const option = resolveOptions(property).options.find(item => Object.is(item.value, value));
  return option?.label ?? String(value);
}

type OptionData = {
  options: FormOption[];
  hasStaticSource: boolean;
};

function isOptionValue(value: unknown): value is OptionValue {
  return typeof value === 'string' || typeof value === 'number';
}

function getCachedOptionMap(
  source: readonly unknown[],
  labels: readonly string[] | undefined,
): FormOption[] | undefined {
  if (source.length === 0) return EMPTY_OPTIONS;

  const sourceKey = source as object;
  const labelsKey = (labels || NO_LABELS) as object;
  let byLabels = optionCache.get(sourceKey);
  if (!byLabels) {
    byLabels = new WeakMap<object, FormOption[]>();
    optionCache.set(sourceKey, byLabels);
  }

  const cached = byLabels.get(labelsKey);
  if (cached) return cached;

  const mapped: FormOption[] = [];
  for (const [index, entry] of source.entries()) {
    if (isOptionValue(entry)) {
      mapped.push({ label: labels?.[index] ?? String(entry), value: entry });
      continue;
    }

    if (entry && typeof entry === 'object' && 'value' in entry && 'label' in entry) {
      const option = entry as { label: unknown; value: unknown };
      if (isOptionValue(option.value)) {
        mapped.push({
          ...(entry as FormOption),
          label: String(option.label),
          value: option.value,
        });
        continue;
      }
    }

    return undefined;
  }

  byLabels.set(labelsKey, mapped);
  return mapped;
}

/**
 * Resolves only flat selectable x-data. Hierarchical data is intentionally left
 * for explicitly configured components such as Tree.
 */
function resolveFlatData(data: unknown): FormOption[] | undefined {
  if (!Array.isArray(data)) return undefined;
  return getCachedOptionMap(data, undefined);
}

function resolveOptions(property: JSONSchemaProperty): OptionData {
  // Explicit options have priority, including an intentionally empty array.
  if (Array.isArray(property.options)) {
    return {
      options: getCachedOptionMap(property.options, undefined) || EMPTY_OPTIONS,
      hasStaticSource: true,
    };
  }

  // Flat x-data is supported only when every item is a selectable value or a
  // { label, value } option. Arbitrary component-specific x-data is ignored.
  const flatData = resolveFlatData(property['x-data']);
  if (flatData !== undefined) {
    return { options: flatData, hasStaticSource: true };
  }

  if (Array.isArray(property.enum)) {
    return {
      options: getCachedOptionMap(property.enum, property['x-enum-labels']) || EMPTY_OPTIONS,
      hasStaticSource: true,
    };
  }

  if (Array.isArray(property.items?.enum)) {
    const labels = property['x-enum-labels'] || property.items['x-enum-labels'];
    return {
      options: getCachedOptionMap(property.items.enum, labels) || EMPTY_OPTIONS,
      hasStaticSource: true,
    };
  }

  return { options: EMPTY_OPTIONS, hasStaticSource: false };
}

function translateResolvedOptions(
  options: FormOption[],
  translations?: Record<string, string>,
): FormOption[] {
  if (!translations || options.length === 0) return options;

  let byTranslations = translatedOptionsCache.get(options);
  if (!byTranslations) {
    byTranslations = new WeakMap<Record<string, string>, FormOption[]>();
    translatedOptionsCache.set(options, byTranslations);
  }

  const cached = byTranslations.get(translations);
  if (cached) return cached;

  const translated = options.map((option) => ({
    ...option,
    label: translations[String(option.value)] ?? option.label,
  }));
  byTranslations.set(translations, translated);
  return translated;
}

function normalizeComponentName(component: string | undefined): string | undefined {
  if (component === 'auto-complete') return 'autocomplete';
  return component;
}

function isOptionComponent(component: string | undefined): boolean {
  return component === 'select'
    || component === 'radio'
    || component === 'checkbox'
    || component === 'checkbox-group'
    || component === 'multiselect'
    || component === 'autocomplete';
}

function isCompatibleOptionComponent(component: string | undefined, property: JSONSchemaProperty): boolean {
  if (!component) return false;
  if (property.type === 'array') {
    return component === 'checkbox'
      || component === 'checkbox-group'
      || component === 'multiselect'
      || component === 'autocomplete';
  }
  if (property.type === 'string' || property.type === 'number' || property.type === 'integer') {
    return component === 'select'
      || component === 'radio'
      || component === 'autocomplete'
      || (component === 'multiselect' && Array.isArray(property.enum));
  }
  return false;
}

function toAutocompleteOptions(options: FormOption[]) {
  if (options.length === 0) return EMPTY_AUTOCOMPLETE_OPTIONS;

  const cached = autocompleteOptionCache.get(options);
  if (cached) return cached;

  const mapped = options.map((option) => ({ label: option.label, value: String(option.value) }));
  autocompleteOptionCache.set(options, mapped);
  return mapped;
}

/**
 * Resolves a single JSON Schema property into a renderable form field config.
 */
export function resolveField(
  name: string,
  property: JSONSchemaProperty,
  value: any,
  onChange: (value: any) => void,
  required: boolean,
  disabled: boolean = false,
  fieldError?: string,
  fetchOptions?: FetchOptions,
  optionTranslations?: Record<string, string>,
  arrayErrors?: Record<string, string>,
  onButtonClick?: (action: string, explicit?: boolean) => void,
  isActionAvailable?: (action: string, explicit: boolean) => boolean,
  fieldPath = name,
  renderers?: FieldRendererRegistry,
  viewMode = false,
): FormFieldConfig {
  const label = property.title || name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, ' ');
  const hint = property.description;
  const placeholder = property['x-placeholder'];
  const isDisabled = disabled || !!property.readOnly;
  if (viewMode && property['x-component'] === 'button') {
    return { name, path: fieldPath, label, required: false, useFormFieldLabel: false, component: <></> };
  }
  if (viewMode && property['x-component'] !== 'hidden' && property['x-component'] !== 'button') {
    return {
      name, path: fieldPath, label, required: false, useFormFieldLabel: true,
      showLabel: property['x-show-label'] !== false, description: hint,
      component: <output>{displayValue(value, property)}</output>,
    };
  }
  const registeredName = property['x-component'];
  const Registered = getFieldRenderer(registeredName, renderers);
  if (Registered) {
    return {
      name, path: fieldPath, label, required, useFormFieldLabel: true,
      showLabel: property['x-show-label'] !== false, error: fieldError, description: hint,
      component: <Registered name={name} path={fieldPath} label={label} property={property}
        value={value} required={required} disabled={isDisabled} readOnly={!!property.readOnly}
        error={fieldError} onChange={next => { if (!isDisabled) onChange(next); }} />,
    };
  }
  const emitChange = onChange;
  onChange = next => { if (!isDisabled) emitChange(next); };

  // Accessibility props
  const ariaDescribedByParts: string[] = [];
  if (property['x-aria-described-by']) ariaDescribedByParts.push(property['x-aria-described-by']);
  const ariaDescribedBy = ariaDescribedByParts.length > 0 ? ariaDescribedByParts.join(' ') : undefined;
  const ariaLabel = property['x-aria-label'] || undefined;

  // Normalize undefined values to prevent uncontrolled component warnings
  let normalizedValue = value;
  if (value === undefined || value === null) {
    if (property.type === 'boolean') normalizedValue = false;
    else if (property.type === 'number' || property.type === 'integer') normalizedValue = '';
    else if (property.type === 'array') normalizedValue = EMPTY_VALUE_ARRAY;
    else normalizedValue = '';
  }
  const arrayValue = Array.isArray(normalizedValue) ? normalizedValue : EMPTY_VALUE_ARRAY;

  const validation = {
    minLength: property.minLength,
    maxLength: property.maxLength,
    min: property.minimum,
    max: property.maximum,
    pattern: property.pattern,
  };

  // Common validation props to pass to Input components
  const inputValidationProps: Record<string, any> = { error: fieldError, validateOnBlur: false };
  if (property.minLength !== undefined) inputValidationProps.minLength = property.minLength;
  if (property.maxLength !== undefined) inputValidationProps.maxLength = property.maxLength;
  if (property.minimum !== undefined) inputValidationProps.min = property.minimum;
  if (property.maximum !== undefined) inputValidationProps.max = property.maximum;
  if (property.pattern) inputValidationProps.pattern = property.pattern;
  if (property['x-error-message']) inputValidationProps.errorMessage = property['x-error-message'];

  const customComponent = normalizeComponentName(property['x-component']);
  const hasExplicitComponent = property['x-component'] !== undefined;
  const optionData = resolveOptions(property);
  const options = translateResolvedOptions(optionData.options, optionTranslations);
  const hasXref = property['x-xref-url'] !== undefined;
  const objectArray = property.type === 'array' && property.items?.type === 'object' && !!property.items.properties;
  const fileArray = property.type === 'array' && (!!property['x-accept'] || property.items?.format === 'binary');
  const explicitOptionComponent = !objectArray && !fileArray && isOptionComponent(customComponent) && isCompatibleOptionComponent(customComponent, property)
    ? customComponent
    : undefined;
  const supportsAutomaticOptions = property.type === 'array'
    || property.type === 'string'
    || property.type === 'number'
    || property.type === 'integer';
  const inferredOptionComponent = !hasExplicitComponent && supportsAutomaticOptions && !objectArray && !fileArray && (optionData.hasStaticSource || hasXref)
    ? property.type === 'array' ? 'multiselect' : 'select'
    : undefined;
  const optionComponent = explicitOptionComponent || inferredOptionComponent;

  let component: React.ReactElement;
  let useFormFieldLabel = true;

  // --- Custom x-component overrides ---
  if (customComponent === 'hidden') {
    component = <Hidden name={name} />;
    useFormFieldLabel = false;
  }
  else if (customComponent === 'button') {
    const action = property['x-button-action'] || name;
    const explicit = !!property['x-button-action'];
    const unavailable = property['x-button-type'] !== 'submit' && !!isActionAvailable && !isActionAvailable(action, explicit);
    component = (
      <><Button type={property['x-button-type'] || 'button'} variant={property['x-button-variant'] || 'primary'}
        onClick={() => {
          if (property['x-button-type'] !== 'submit') onButtonClick?.(action, explicit);
        }} disabled={isDisabled || unavailable}>
        {label}
      </Button>{unavailable && <span className="wx-df-action-help">Action unavailable: {action}</span>}</>
    );
    useFormFieldLabel = false;
  }
  else if (customComponent === 'tree') {
    const { valueMode = 'nodes', ...config } = property['x-tree-config'] ?? {};
    const source = property['x-data'] ?? EMPTY_VALUE_ARRAY;
    const legacy = valueMode === 'nodes';
    const data = legacy && arrayValue.length && arrayValue.every(item => item && typeof item === 'object' && 'name' in item)
      ? arrayValue : source;
    component = <Tree {...config} data={data} ariaLabel={ariaLabel || label}
      disabled={disabled} readOnly={property.readOnly}
      returnOnlyLeaves={valueMode === 'leaves'}
      value={legacy ? undefined : value ?? null}
      onChange={legacy ? onChange : undefined}
      onValueChange={legacy ? undefined : onChange} />;
  }
  else if (customComponent === 'link') {
    component = <Link label={label} href={property['x-href'] || normalizedValue || undefined} target={property['x-target'] || undefined} disabled={isDisabled} />;
    useFormFieldLabel = false;
  }
  else if (customComponent === 'html-editor' || customComponent === 'htmlEditor') {
    component = <HtmlEditor ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} value={normalizedValue} onChange={onChange} disabled={isDisabled} />;
  }
  else if (customComponent === 'html-content') {
    component = <HtmlContent content={normalizedValue || property['x-value'] || property.default || ''} />;
    useFormFieldLabel = false;
  }
  else if (customComponent === 'iframe') {
    component = (
      <IFrame
        src={property['x-src'] || ''}
        title={property['x-title'] || label}
        label={label}
        height={property['x-height'] || 400}
        sandbox={property['x-sandbox']}
        hint={hint}
      />
    );
    useFormFieldLabel = false;
  }
  else if (customComponent === 'image') {
    component = (
      <Image
        src={property['x-src'] || normalizedValue || ''}
        alt={property['x-alt'] || label}
        caption={property['x-caption']}
        fit={property['x-fit']}
        rounded={property['x-rounded']}
        width={property['x-width']}
        height={property['x-height']}
      />
    );
    useFormFieldLabel = false;
  }
  else if (customComponent === 'speech-to-text-textarea' || customComponent === 'speechToTextTextarea') {
    component = <SpeechToTextTextarea aria-label={ariaLabel || label} aria-describedby={ariaDescribedBy} required={required} maxLength={property.maxLength} rows={property['x-rows']} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={isDisabled} error={fieldError} />;
  }
  else if (customComponent === 'date-range-picker' || customComponent === 'dateRange') {
    const dateRange = Array.isArray(value) ? value.map(pickerDate) : [null, null];
    component = (
      <DateRangePicker ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} startDate={dateRange[0]} endDate={dateRange[1]} dateFormat={property['x-date-format']} onChange={onChange} disabled={isDisabled} />
    );
  }
  else if (customComponent === 'textarea') {
    component = <Textarea ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} required={required} error={fieldError} maxLength={property.maxLength} rows={property['x-rows']} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
  }
  else if (customComponent === 'slider') {
    component = <Slider value={value || property.minimum || 0} onChange={onChange} disabled={isDisabled} min={property.minimum} max={property.maximum} hint={hint} ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} />;
  }
  // Option component selection is independent from whether a static option
  // source exists. This keeps explicitly configured empty/loading controls in
  // their configured mode.
  else if (optionComponent === 'select') {
    component = (
      <Select
        preserveValueType
        aria-label={ariaLabel || label}
        options={options}
        searchable={!!property['x-searchable']}
        placeholder={placeholder}
        required={required}
        error={fieldError}
        value={normalizedValue}
        onChange={onChange}
        disabled={isDisabled}
        fetchOptions={fetchOptions}
        xrefUrl={property['x-xref-url']}
        xrefIdProp={property['x-xref-id-prop']}
        xrefDisplayProp={property['x-xref-display-prop']}
      />
    );
  }
  else if (optionComponent === 'radio') {
    component = (
      <Radio
        name={name}
        options={options}
        columns={property['x-columns']}
        error={fieldError}
        value={normalizedValue}
        onChange={onChange}
        disabled={isDisabled}
        ariaDescribedBy={ariaDescribedBy}
        fetchOptions={fetchOptions}
        xrefUrl={property['x-xref-url']}
        xrefIdProp={property['x-xref-id-prop']}
        xrefDisplayProp={property['x-xref-display-prop']}
      />
    );
  }
  else if (optionComponent === 'checkbox' || optionComponent === 'checkbox-group') {
    component = (
      <Checkbox
        label={label}
        groupLabel={label}
        name={name}
        ariaDescribedBy={ariaDescribedBy}
        options={options}
        columns={property['x-columns']}
        error={fieldError}
        value={arrayValue}
        onChange={(nextValue) => onChange(nextValue)}
        disabled={isDisabled}
        fetchOptions={fetchOptions}
        xrefUrl={property['x-xref-url']}
        xrefIdProp={property['x-xref-id-prop']}
        xrefDisplayProp={property['x-xref-display-prop']}
      />
    );
    useFormFieldLabel = false;
  }
  else if (optionComponent === 'multiselect') {
    component = (
      <Select
        preserveValueType
        aria-label={ariaLabel || label}
        options={options}
        multiple
        showSelectAll
        searchable={!!property['x-searchable']}
        placeholder={placeholder}
        required={required}
        error={fieldError}
        value={arrayValue}
        onChange={onChange}
        disabled={isDisabled}
        fetchOptions={fetchOptions}
        xrefUrl={property['x-xref-url']}
        xrefIdProp={property['x-xref-id-prop']}
        xrefDisplayProp={property['x-xref-display-prop']}
      />
    );
  }
  else if (optionComponent === 'autocomplete') {
    component = (
      <Autocomplete
        ariaLabel={ariaLabel || label}
        ariaDescribedBy={ariaDescribedBy}
        hint={hint}
        options={toAutocompleteOptions(options)}
        value={typeof normalizedValue === 'string' ? normalizedValue : String(normalizedValue ?? '')}
        onChange={onChange}
        placeholder={placeholder}
        error={fieldError}
        fetchOptions={fetchOptions}
        xrefUrl={property['x-xref-url']}
        xrefIdProp={property['x-xref-id-prop']}
        xrefDisplayProp={property['x-xref-display-prop']}
        disabled={isDisabled}
      />
    );
  }
  // --- Boolean -> Switch / Checkbox ---
  else if (property.type === 'boolean') {
    if (customComponent === 'checkbox') {
      component = <Checkbox label={label} checked={normalizedValue} onChange={(checked) => onChange(checked)} disabled={isDisabled} />;
      useFormFieldLabel = false;
    } else {
      component = <Switch label={label} checked={normalizedValue} onChange={(e) => onChange((e as React.ChangeEvent<HTMLInputElement>).target.checked)} disabled={isDisabled} />;
      useFormFieldLabel = false;
    }
  }
  // --- String with format ---
  else if (property.type === 'string') {
    if (property.format === 'date') {
      const minDate = property['x-show-past-dates'] === false ? new Date() : undefined;
      const maxDate = property['x-show-future-dates'] === false ? new Date() : undefined;
      component = <DatePicker ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} value={pickerDate(value)} placeholder={placeholder} dateFormat={property['x-date-format']} minDate={minDate} maxDate={maxDate} onChange={onChange} disabled={isDisabled} />;
    } else if (property.format === 'date-time') {
      const minDate = property['x-show-past-dates'] === false ? new Date() : undefined;
      const maxDate = property['x-show-future-dates'] === false ? new Date() : undefined;
      component = <DateTimePicker ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} value={pickerDate(value)} placeholder={placeholder} dateFormat={property['x-date-format']} minDate={minDate} maxDate={maxDate} onChange={onChange} disabled={isDisabled} />;
    } else if (property.format === 'time') {
      component = <TimePicker ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} value={pickerDate(value)} placeholder={placeholder} timeFormat={property['x-time-format']} onChange={onChange} disabled={isDisabled} />;
    } else if (property.format === 'email') {
      component = <Input name={name} type="email" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    } else if (property.format === 'uri' || property.format === 'url') {
      component = <Input name={name} type="url" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    } else if (property.format === 'tel') {
      component = <Input name={name} type="tel" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} mask={property['x-mask']} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    } else if (property.format === 'password') {
      component = <Input name={name} type="password" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    } else if (property.format === 'html' || property.contentMediaType === 'text/html') {
      component = <HtmlEditor ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} value={normalizedValue} onChange={onChange} disabled={isDisabled} />;
    } else if (property.format === 'binary' || property.contentMediaType?.startsWith('image/') || property.contentMediaType?.startsWith('application/')) {
      component = (
        <FileUpload ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} accept={property['x-accept']}
          maxSize={property['x-file-size'] ? property['x-file-size'] * 1024 * 1024 : undefined}
          format={property['x-file-format'] as 'blob' | 'binary'} showPreview={property['x-show-file-preview']}
          autoUpload={property['x-skip-file-upload-btn'] !== undefined ? !property['x-skip-file-upload-btn'] : undefined}
          browseButtonText={property['x-browse-button-text']} showLastModified={property['x-show-last-modified']}
          onChange={onChange} disabled={isDisabled} />
      );
    } else if (property.maxLength && property.maxLength > 200) {
      component = <Textarea ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} required={required} error={fieldError} maxLength={property.maxLength} rows={property['x-rows']} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    } else {
      component = <Input name={name} ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    }
  }
  // --- Number / Integer ---
  else if (property.type === 'number' || property.type === 'integer') {
    if (property['x-currency-symbol']) {
      component = (
        <Currency ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} currencySymbol={property['x-currency-symbol']}
          currencySymbolPosition={property['x-currency-position'] || 'start'} precision={property['x-precision'] || 2}
          thousandSeparator={property['x-thousand-separator'] || ','} decimalSeparator={property['x-decimal-separator'] || '.'}
          hint={hint} required={required} error={fieldError} value={normalizedValue} onChange={onChange} placeholder={placeholder} disabled={isDisabled} />
      );
    } else if (property['x-mask']) {
      component = (
        <Input name={name} type="number" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} mask={property['x-mask']}
          thousandSeparator={property['x-thousand-separator'] || ','} decimalSeparator={property['x-decimal-separator'] || '.'}
          decimalScale={property['x-decimal-scale'] || 2} hint={hint} required={required} {...inputValidationProps}
          value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />
      );
    } else if (property.minimum !== undefined && property.maximum !== undefined && customComponent === 'slider') {
      component = <Slider value={value ?? property.minimum} onChange={onChange} disabled={isDisabled} min={property.minimum} max={property.maximum} hint={hint} ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} />;
    } else {
      component = <Input name={name} type="number" ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
    }
  }
  // --- Array ---
  else if (property.type === 'array') {
    if (objectArray) {
      component = (
        <FormArray label={label} itemSchema={{ type: 'object', properties: property.items!.properties!,
            required: Array.isArray(property.items!.required) ? property.items!.required : undefined }}
          value={arrayValue} onChange={onChange} canAdd={property['x-can-add']} canDelete={property['x-can-delete']}
          canReorder={property['x-can-reorder']}
          addButtonTitle={property['x-add-button-title']} deleteButtonTitle={property['x-delete-button-title']}
          minItems={property['x-min-items'] ?? property.minItems} maxItems={property['x-max-items'] ?? property.maxItems}
          disabled={disabled} readOnly={property.readOnly} fetchOptions={fetchOptions} errors={arrayErrors} onButtonClick={onButtonClick}
          isActionAvailable={isActionAvailable} path={fieldPath} renderers={renderers} />
      );
      useFormFieldLabel = false;
    } else if (fileArray) {
      component = (
        <FileUpload ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} error={fieldError} multiple accept={property['x-accept']}
          maxSize={property['x-file-size'] ? property['x-file-size'] * 1024 * 1024 : undefined}
          showPreview={property['x-show-file-preview']} showLastModified={property['x-show-last-modified']}
          autoUpload={property['x-skip-file-upload-btn'] !== undefined ? !property['x-skip-file-upload-btn'] : undefined}
          browseButtonText={property['x-browse-button-text']} onChange={onChange} disabled={isDisabled} />
      );
    } else {
      // Preserve the established fallback for unconfigured arrays. Flat x-data
      // is only passed after it has been validated as selectable data.
      component = (
        <Autocomplete
          ariaLabel={ariaLabel || label}
          ariaDescribedBy={ariaDescribedBy}
          options={toAutocompleteOptions(options)}
          value={typeof normalizedValue === 'string' ? normalizedValue : String(normalizedValue ?? '')}
          onChange={onChange}
          error={fieldError}
          disabled={isDisabled}
        />
      );
    }
  }
  // --- Default ---
  else {
    component = <Input name={name} ariaLabel={ariaLabel || label} ariaDescribedBy={ariaDescribedBy} hint={hint} required={required} {...inputValidationProps} value={normalizedValue} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} readOnly={property.readOnly} />;
  }

  if (property.readOnly && !disabled && property.type === 'boolean') {
    component = <output aria-label={ariaLabel || label}>{value ? 'Yes' : 'No'}</output>;
    useFormFieldLabel = true;
  } else if (property.readOnly && !disabled && !hasXref &&
    (optionComponent === 'select' || optionComponent === 'multiselect' || optionComponent === 'autocomplete' ||
      optionComponent === 'radio' || optionComponent === 'checkbox-group' || optionComponent === 'checkbox')) {
    const values = Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
    const labels = values.map(item => options.find(option => Object.is(option.value, item))?.label ?? String(item));
    component = <output aria-label={ariaLabel || label}>{labels.join(', ') || '—'}</output>;
    useFormFieldLabel = true;
  }
  return { name, label, component, required, useFormFieldLabel, showLabel: property['x-show-label'] !== false,
    error: fieldError, description: hint, path: fieldPath, validation };
}
