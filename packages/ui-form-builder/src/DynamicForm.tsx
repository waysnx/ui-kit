import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  Button, useTranslation, validateRequired, validateEmail, validatePattern,
  validateMinLength, validateMaxLength, validateMin, validateMax,
} from '@waysnx/ui-core';
import type {
  JSONSchema,
  JSONSchemaProperty,
  FormLayout,
  LayoutSettings,
  GridRow,
  GridCell,
  CellSettings,
  FormFieldConfig,
  FetchOptions,
  TypedJSONSchema,
  FieldRendererRegistry,
} from './types';
import { DEFAULT_LAYOUT_SETTINGS } from './types';
import { getFieldRenderer, resolveField } from './DynamicField';
import { getFieldValue, shouldShowField, shouldDisableField, shouldRequireField } from './conditionalLogic';
import { FORM_BUILDER_API_URL } from './config';
import './DynamicForm.css';
import { formatFormData, isValidDateValue } from './valueFormatting';
import { parseFormConfig } from './parseFormConfig';
import type { FormSchemaDiagnostic } from './schemaDiagnostics';
import { DependentField, fieldDependencies } from './DependentField';
import { createEmptyItem } from './FormArray';
import { FieldLabel } from './FieldLabel';

interface FieldTranslation {
  label?: string;
  placeholder?: string;
  helpText?: string;
  validation?: Record<string, string>;
  options?: Record<string, string>;
}

export type FormLayoutLoader = (
  id: string,
  options: { signal: AbortSignal },
) => Promise<{ schema: JSONSchema | string; layout?: FormLayout | string }>;

const defaultLayoutLoader: FormLayoutLoader = async (id, { signal }) => {
  const response = await fetch(
    `${FORM_BUILDER_API_URL}pageLayouts/layout/${encodeURIComponent(id)}`, { signal },
  );
  if (!response.ok) throw new Error(`Failed to load layout (${response.status})`);
  return response.json().catch(() => {
    throw new Error('Form layout not found or API returned empty response. Ensure the formLayoutId is valid.');
  });
};

function DismissibleInfo({ text, dismissLabel }: { text: string; dismissLabel: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div className="wx-df-info">
      <span>{text}</span>
      <button type="button" className="wx-df-info-close" onClick={() => setDismissed(true)} aria-label={dismissLabel}>×</button>
    </div>
  );
}

export type FormAction<T extends object = Record<string, any>> = (data: T) => void | Promise<void>;
/** Field paths map to user-facing validation messages. */
export type FormValidationErrors = Record<string, string>;
export type FormValidator<T extends object = Record<string, any>> = (
  data: FormDraft<T>,
  options: { signal: AbortSignal },
) => FormValidationErrors | Promise<FormValidationErrors>;
export interface DynamicFormApi<T extends object = Record<string, any>> {
  getData: () => FormDraft<T>;
  reset: () => void;
  /** Synchronous schema and external-error validation. */
  validate: () => boolean;
  /** Includes custom and asynchronous validators. */
  validateAsync: () => Promise<boolean>;
  getState: () => DynamicFormState;
}
export interface DynamicFormState {
  isDirty: boolean;
  /** Top-level fields whose current values differ from the reset baseline. */
  dirtyFields: Record<string, boolean>;
  /** Field paths that have been visited and blurred. */
  touchedFields: Record<string, boolean>;
}
function externalValidation(errors?: FormValidationErrors) {
  return Object.entries(errors || {}).filter(([, message]) => !!message).map(([fieldName, detail]) => ({
    fieldName, detail, message: fieldName + ' - ' + detail,
  }));
}
/** Editable values can differ from submitted schema values. */
export type FormDraftValue<V> = V extends number ? V | `${number}` | '' :
  V extends string ? V | Date : V extends Date | Blob ? V : V extends readonly (infer Item)[] ? FormDraftValue<Item>[] :
  V extends object ? FormDraft<V> : V;
export type FormDraft<T extends object> = { [K in keyof T]: FormDraftValue<T[K]> };
export type FieldChangeArgs<T extends object> = string extends keyof T
  ? [name: string, value: any, data: T]
  : { [K in keyof T & string]: [name: K, value: FormDraftValue<T[K]>, data: FormDraft<T>] }[keyof T & string];

export interface DynamicFormProps<T extends object = Record<string, any>> {
  /** JSON Schema for the form. Required unless formLayoutId is provided. */
  schema?: (string extends keyof T ? JSONSchema : TypedJSONSchema<T>) | string;
  /** Optional layout. When omitted, fields render in schema order with a Submit button. */
  formLayout?: FormLayout | string;
  /**
   * Page layout ID to load schema and layout from the WaysNX API.
   * When provided, schema and formLayout props are not needed.
   * The library fetches from: https://api.apiformbuilder.com/pageLayouts/layout/{formLayoutId}
   */
  formLayoutId?: string;
  /** Override the layout API. Called with the ID and an abort signal. */
  loadFormLayout?: FormLayoutLoader;
  formData?: T;
  formClass?: string;
  isFormReadonly?: boolean;
  /** View mode renders field values as text and hides form actions. */
  mode?: 'edit' | 'view';
  onSubmit?: (data: T) => void;
  /** Additional form-level or cross-field validation, run before submission. */
  validators?: FormValidator<T>[];
  /** Server or application errors, keyed by field path. Block submission while present. */
  errors?: FormValidationErrors;
  /** Called when dirty or touched state changes. */
  onStateChange?: (state: DynamicFormState) => void;
  /** Components keyed by the schema's x-component name. */
  renderers?: FieldRendererRegistry;
  /** Receives non-blocking schema warnings, including unregistered component names. */
  onSchemaWarning?: (warning: FormSchemaDiagnostic) => void;
  onBtnClick?: (buttonName: string) => void;
  /** Explicit handlers for x-button-action. Unknown actions are disabled. */
  actions?: Record<string, FormAction<FormDraft<T>>>;
  onFieldChange?: (...args: FieldChangeArgs<T>) => void;
  onFormReady?: (form: DynamicFormApi<T>) => void;
  /**
   * Field-level translations. Keys are field names, values contain translated text.
   * Example: { firstName: { label: 'Nombre', placeholder: 'Ingrese nombre' } }
   */
  translations?: Record<string, FieldTranslation>;
  /**
   * Whether to show the top-level error summary block when form validation fails on submit.
   * Individual fields always show their own inline error messages regardless of this setting.
   * Default: false (summary hidden — inline field errors are sufficient for most cases).
   * Set to true to show the accessible error summary list above the form for screen reader users.
   */
  showErrorSummary?: boolean;
  /** Test ID for targeting the form element in tests */
  testId?: string;
  /** Fetches dynamic xref options for option-based fields. */
  fetchOptions?: FetchOptions;
}

function mapControlType(cellSettings: CellSettings): string | undefined {
  const ct = cellSettings.controlType;
  if (!ct) return undefined;
  const map: Record<string, string> = {
    hidden: 'hidden', textarea: 'textarea', select: 'select', multiselect: 'multiselect',
    autocomplete: 'autocomplete', 'auto-complete': 'autocomplete',
    'html-editor': 'html-editor', 'html-content': 'html-content', 'file-upload': 'file-upload',
    toggle: 'toggle', checkbox: 'checkbox', 'checkbox-group': 'checkbox-group', radio: 'radio',
    slider: 'slider', button: 'button', link: 'link', html: 'html',
    tree: 'tree', 'date-range': 'date-range-picker',
  };
  return map[ct];
}

function mergeWithSchema(
  schemaProperty: JSONSchemaProperty | undefined,
  cellSettings: CellSettings,
): JSONSchemaProperty {
  const base: JSONSchemaProperty = { ...(schemaProperty || { type: 'string' }) };

  if (cellSettings.title !== undefined) base.title = cellSettings.title;
  if (cellSettings.pattern !== undefined) base.pattern = cellSettings.pattern;
  if (cellSettings.readonly) {
    base.readOnly = true;
  }
  if (cellSettings['x-col-size'] !== undefined) base['x-col-size'] = cellSettings['x-col-size'];
  if (cellSettings['x-col-size-sm'] !== undefined) base['x-col-size-sm'] = cellSettings['x-col-size-sm'];
  if (cellSettings['x-columns'] !== undefined) base['x-columns'] = cellSettings['x-columns'];
  if (cellSettings['x-rows'] !== undefined) base['x-rows'] = cellSettings['x-rows'];
  if (cellSettings.options !== undefined) base.options = cellSettings.options;
  if (cellSettings['x-data'] !== undefined) base['x-data'] = cellSettings['x-data'];
  if (cellSettings['x-enum-labels'] !== undefined) base['x-enum-labels'] = cellSettings['x-enum-labels'];
  if (cellSettings['x-xref-url'] !== undefined) base['x-xref-url'] = cellSettings['x-xref-url'];
  if (cellSettings['x-depends-on'] !== undefined) base['x-depends-on'] = cellSettings['x-depends-on'];
  if (cellSettings['x-button-type'] !== undefined) base['x-button-type'] = cellSettings['x-button-type'];
  if (cellSettings['x-button-variant'] !== undefined) base['x-button-variant'] = cellSettings['x-button-variant'];
  if (cellSettings['x-button-action'] !== undefined) base['x-button-action'] = cellSettings['x-button-action'];
  if (cellSettings['x-xref-id-prop'] !== undefined) base['x-xref-id-prop'] = cellSettings['x-xref-id-prop'];
  if (cellSettings['x-xref-display-prop'] !== undefined) base['x-xref-display-prop'] = cellSettings['x-xref-display-prop'];
  if (cellSettings['x-placeholder'] !== undefined) base['x-placeholder'] = cellSettings['x-placeholder'];
  if (cellSettings['x-show-label'] !== undefined) base['x-show-label'] = cellSettings['x-show-label'];
  if (cellSettings['x-searchable'] !== undefined) base['x-searchable'] = cellSettings['x-searchable'];

  const mapped = mapControlType(cellSettings);
  if (mapped && schemaProperty?.['x-component'] === undefined) base['x-component'] = mapped;
  if (cellSettings.controlType === 'input' && cellSettings.inputType) {
    const formatMap: Record<string, string> = { email: 'email', tel: 'tel', password: 'password', url: 'uri' };
    if (formatMap[cellSettings.inputType]) base.format = formatMap[cellSettings.inputType];
  }
  return base;
}

function createInitialData(schema: JSONSchema): Record<string, any> {
  const data: Record<string, any> = {};
  Object.entries(schema.properties).forEach(([key, prop]) => {
    if (prop.default !== undefined) data[key] = prop.default;
    else if (prop.type === 'boolean') data[key] = false;
    else if (prop.type === 'array' && prop.items?.type === 'object' && prop.items.properties) {
      const itemSchema: JSONSchema = { type: 'object', properties: prop.items.properties };
      data[key] = Array.from({ length: Math.max(0, prop['x-min-items'] ?? prop.minItems ?? 0) }, () => createEmptyItem(itemSchema));
    }
    else if (prop.type === 'array') data[key] = [];
    else if (prop.type === 'object' && prop.properties) data[key] = createInitialData({ type: 'object', properties: prop.properties });
    else data[key] = '';
  });
  return data;
}

/** Create one row per schema property in declaration order. */
function createDefaultLayout(schema: JSONSchema): FormLayout {
  return {
    settings: {
      ...DEFAULT_LAYOUT_SETTINGS,
      buttons: [{ name: 'submit', label: 'Submit', type: 'submit', appearance: 'primary' }],
    },
    rows: Object.keys(schema.properties).map(fieldName => ({
      cells: [{ settings: { fieldName } }],
    })),
  };
}

function isEmpty(val: any): boolean {
  return !validateRequired(val).isValid;
}

// Treat equivalent JSON records as the same baseline when a parent recreates them.
function sameRecordValue(a: unknown, b: unknown, seen = new WeakMap<object, object>()): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (!Array.isArray(a) && (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype)) return false;
  if (seen.has(a)) return seen.get(a) === b;
  seen.set(a, b);
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  return Object.keys(left).length === Object.keys(right).length &&
    Object.keys(left).every(key => Object.prototype.hasOwnProperty.call(right, key) && sameRecordValue(left[key], right[key], seen));
}

/** Collect all cells from layout rows (recursive for nested grids) */
function collectCells(rows: GridRow[]): GridCell[] {
  const cells: GridCell[] = [];
  for (const row of rows) {
    for (const cell of row.cells) {
      if (cell.nestedGrid) cells.push(...collectCells(cell.nestedGrid.rows));
      else cells.push(cell);
    }
  }
  return cells;
}

/** Supply a type argument to check schema fields and callback values. */
export function DynamicForm<T extends object = Record<string, any>>(props: DynamicFormProps<NoInfer<T>>) {
  return <DynamicFormInternal {...props as unknown as DynamicFormProps} />;
}

function DynamicFormInternal({
  schema: schemaProp,
  formLayout: layoutProp,
  formLayoutId,
  loadFormLayout = defaultLayoutLoader,
  formData: initialData,
  formClass = '',
  isFormReadonly = false,
  mode = 'edit',
  onSubmit,
  validators,
  errors: externalErrors,
  onStateChange,
  renderers,
  onSchemaWarning,
  onBtnClick,
  actions,
  onFieldChange,
  onFormReady,
  translations,
  showErrorSummary = false,
  testId,
  fetchOptions,
}: DynamicFormProps) {
  const { t } = useTranslation();
  // State for remote loading via formLayoutId
  const [remote, setRemote] = useState<{
    id: string;
    loader: FormLayoutLoader;
    schema?: JSONSchema | string;
    layout?: FormLayout | string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!formLayoutId) {
      setRemote(null);
      return;
    }
    const controller = new AbortController();
    setRemote(null);
    Promise.resolve()
      .then(() => loadFormLayout(formLayoutId, { signal: controller.signal }))
      .then((data) => {
        if (controller.signal.aborted) return;
        if (!data?.schema) throw new Error('Form layout response must include a schema.');
        setRemote({ id: formLayoutId, loader: loadFormLayout, schema: data.schema, layout: data.layout });
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setRemote({ id: formLayoutId, loader: loadFormLayout, error: err?.message || 'Failed to load form layout.' });
        }
      });
    return () => controller.abort();
  }, [formLayoutId, loadFormLayout]);

  const currentRemote = remote?.id === formLayoutId && remote?.loader === loadFormLayout ? remote : null;
  const resolvedSchemaProp = formLayoutId ? currentRemote?.schema : schemaProp;
  const resolvedLayoutProp = formLayoutId ? currentRemote?.layout : layoutProp;
  const config = useMemo(
    () => resolvedSchemaProp === undefined ? null : parseFormConfig(resolvedSchemaProp, resolvedLayoutProp, renderers),
    [resolvedSchemaProp, resolvedLayoutProp, renderers],
  );
  const warningRef = useRef(onSchemaWarning);
  warningRef.current = onSchemaWarning;
  useEffect(() => {
    if (!config || !('warnings' in config)) return;
    for (const warning of config.warnings) {
      if (warningRef.current) warningRef.current(warning);
      else if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
        console.warn('DynamicForm schema:', warning.path, warning.message);
      }
    }
  }, [config]);

  // Show loading/error states when using formLayoutId
  if (formLayoutId && !currentRemote) {
    return (
      <div className="wx-dynamic-form" style={{ padding: '24px', textAlign: 'center', color: 'var(--wx-color-text-muted)' }}>
        {t('formBuilder.loading')}
      </div>
    );
  }

  if (formLayoutId && currentRemote?.error) {
    return (
      <div role="alert" className="wx-dynamic-form" style={{ padding: '24px', color: 'var(--wx-color-error)' }}>
        {currentRemote.error}
      </div>
    );
  }

  if (!config) return null;
  if (!('schema' in config)) {
    return <div role="alert" className="wx-dynamic-form">{config.error}</div>;
  }

  return <DynamicFormInner
    schemaProp={config.schema}
    layoutProp={config.layout}
    initialData={initialData}
    formClass={formClass}
    isFormReadonly={isFormReadonly}
    mode={mode}
    onSubmit={onSubmit}
    validators={validators}
    errors={externalErrors}
    onStateChange={onStateChange}
    renderers={renderers}
    onBtnClick={onBtnClick}
    actions={actions}
    onFieldChange={onFieldChange}
    onFormReady={onFormReady}
    translations={translations}
    showErrorSummary={showErrorSummary}
    testId={testId}
    fetchOptions={fetchOptions}
  />;
}

function DynamicFormInner({
  schemaProp,
  layoutProp,
  initialData,
  formClass = '',
  isFormReadonly = false,
  mode = 'edit',
  onSubmit,
  validators,
  errors: externalErrors,
  onStateChange,
  renderers,
  onBtnClick,
  actions,
  onFieldChange,
  onFormReady,
  translations,
  showErrorSummary = false,
  testId,
  fetchOptions,
}: {
  schemaProp: JSONSchema | string;
  layoutProp?: FormLayout | string;
  initialData?: Record<string, any>;
  formClass?: string;
  isFormReadonly?: boolean;
  mode?: 'edit' | 'view';
  onSubmit?: (data: Record<string, any>) => void;
  validators?: FormValidator[];
  errors?: FormValidationErrors;
  onStateChange?: (state: DynamicFormState) => void;
  renderers?: FieldRendererRegistry;
  onBtnClick?: (buttonName: string) => void;
  actions?: Record<string, FormAction>;
  onFieldChange?: (name: string, value: any, formData: Record<string, any>) => void;
  onFormReady?: (form: DynamicFormApi) => void;
  translations?: Record<string, FieldTranslation>;
  showErrorSummary?: boolean;
  testId?: string;
  fetchOptions?: FetchOptions;
}) {
  const { t } = useTranslation();
  const schema: JSONSchema = useMemo(
    () => (typeof schemaProp === 'string' ? JSON.parse(schemaProp) : schemaProp),
    [schemaProp],
  );
  const parsedLayout: FormLayout = useMemo(
    () => layoutProp === undefined
      ? createDefaultLayout(schema)
      : typeof layoutProp === 'string' ? JSON.parse(layoutProp) : layoutProp,
    [layoutProp, schema],
  );
  
  // Merge user-provided settings with defaults to ensure all required properties exist.
  // This prevents crashes when AI agents or users omit buttonsPosition, buttonsAlignment, or buttons.
  const layout: FormLayout = useMemo(() => ({
    ...parsedLayout,
    settings: {
      ...DEFAULT_LAYOUT_SETTINGS,
      ...parsedLayout.settings,
    },
  }), [parsedLayout]);

  const [formData, setFormData] = useState<Record<string, any>>(
    () => initialData || createInitialData(schema),
  );
  const dataRef = useRef(formData);
  const baselineRef = useRef(formData);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const formState = useMemo<DynamicFormState>(() => {
    const dirtyFields: Record<string, boolean> = {};
    const baseline = baselineRef.current;
    for (const key of new Set([...Object.keys(baseline), ...Object.keys(formData)])) {
      if (!sameRecordValue(baseline[key], formData[key])) dirtyFields[key] = true;
    }
    return { isDirty: Object.keys(dirtyFields).length > 0, dirtyFields, touchedFields };
  }, [formData, touchedFields]);
  const stateRef = useRef(formState);
  stateRef.current = formState;
  const stateChangeRef = useRef(onStateChange);
  stateChangeRef.current = onStateChange;
  useEffect(() => { stateChangeRef.current?.(formState); }, [formState]);
  const initialDataRef = useRef(initialData);
  const schemaRef = useRef(schema);
  schemaRef.current = schema;
  const readyRef = useRef(onFormReady);
  readyRef.current = onFormReady;
  const [resetGeneration, setResetGeneration] = useState(0);
  const [validationErrors, setFormErrors] = useState<Array<{ fieldName: string; message: string; detail: string }>>([]);
  const formErrors = useMemo(() => {
    const external = externalValidation(externalErrors);
    return [...external, ...validationErrors.filter(error => !external.some(item => item.fieldName === error.fieldName))];
  }, [externalErrors, validationErrors]);
  const [actionError, setActionError] = useState<string>();
  const actionGeneration = useRef(0);
  const validationController = useRef<AbortController | null>(null);
  const validationConfig = useRef({ validators, externalErrors });
  validationConfig.current = { validators, externalErrors };
  const cancelValidation = useCallback(() => {
    validationController.current?.abort();
    validationController.current = null;
  }, []);
  useEffect(() => () => cancelValidation(), [cancelValidation]);
  const formRef = useRef<HTMLFormElement>(null);
  const pendingFocus = useRef<string | undefined>(undefined);
  const requiredFields = useMemo(() => schema.required || [], [schema]);
  const dependents = useMemo(() => {
    const graph = new Map<string, Set<string>>();
    for (const { settings } of collectCells(layout.rows)) {
      if (!settings.fieldName) continue;
      const property = mergeWithSchema(schema.properties[settings.fieldName], settings);
      for (const parent of fieldDependencies(property)) {
        if (!graph.has(parent)) graph.set(parent, new Set());
        graph.get(parent)!.add(settings.fieldName);
      }
    }
    return graph;
  }, [layout, schema]);

  // Load a new record when the caller supplies a different data object.
  useEffect(() => {
    const previous = initialDataRef.current;
    if (sameRecordValue(previous, initialData)) return;
    cancelValidation();
    initialDataRef.current = initialData;
    const next = initialData || createInitialData(schema);
    dataRef.current = next;
    baselineRef.current = next;
    setFormData(next);
    setTouchedFields({});
    setFormErrors([]);
    setResetGeneration(generation => generation + 1);
  }, [initialData, schema, cancelValidation]);

  const handleChange = useCallback(
    (name: string, value: any) => {
      if (Object.is(dataRef.current[name], value)) return;
      cancelValidation();
      const next = { ...dataRef.current, [name]: value };
      const changed = [name];
      const visited = new Set([name]);
      const clearChildren = (parent: string) => {
        for (const child of dependents.get(parent) || []) {
          if (visited.has(child)) continue;
          visited.add(child);
          const property = schema.properties[child];
          const empty = property?.type === 'array' ? [] : property?.type === 'boolean' ? false : '';
          const previous = next[child];
          if (!(Object.is(previous, empty) || (Array.isArray(previous) && previous.length === 0))) {
            next[child] = empty;
            changed.push(child);
          }
          clearChildren(child);
        }
      };
      clearChildren(name);
      dataRef.current = next;
      setFormData(next);
      for (const field of changed) onFieldChange?.(field, next[field], next);
      setFormErrors((prev) => {
        const belongs = (fieldName: string) => [...visited].some(field =>
          fieldName === field || fieldName.startsWith(field + '.'));
        const remaining = prev.filter(error => !belongs(error.fieldName));
        if (Array.isArray(value) && prev.some(error => belongs(error.fieldName))) {
          return [...remaining, ...errorsRef.current(next).filter(error => belongs(error.fieldName))];
        }
        return remaining;
      });
    },
    [onFieldChange, dependents, schema, cancelValidation],
  );

  // Shared rules for API validation, inline errors and submit summaries.
  const getValidationErrors = useCallback((data: Record<string, any>) => {
    const errors: Array<{ fieldName: string; message: string; detail: string }> = [];
    const seen = new Set<string>();
    const validateField = (name: string, prop: JSONSchemaProperty, value: any,
      context: Record<string, any>, baseRequired: boolean) => {
      if (seen.has(name) || prop['x-component'] === 'hidden' || prop['x-component'] === 'button' ||
        !shouldShowField(prop['x-show-when'], context)) return;
      seen.add(name);
      if (prop.type === 'object' && prop.properties) {
        const object = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        const nestedContext = { ...data, ...context, ...object };
        const requiredNames = Array.isArray(prop.required) ? prop.required : [];
        for (const [key, child] of Object.entries(prop.properties)) {
          validateField(name + '.' + key, child, object[key], nestedContext, requiredNames.includes(key));
        }
        return;
      }
      if (prop.type === 'array' && prop.items?.type === 'object' && prop.items.properties) {
        const items = Array.isArray(value) ? value : [];
        const min = prop['x-min-items'] ?? prop.minItems;
        const max = prop['x-max-items'] ?? prop.maxItems;
        const countError = shouldRequireField(prop['x-required-when'], context, baseRequired) && items.length === 0 ? 'At least one item is required.'
          : min !== undefined && items.length < min ? `At least ${min} items are required.`
          : max !== undefined && items.length > max ? `At most ${max} items are allowed.` : undefined;
        if (countError) errors.push({ fieldName: name, message: (prop.title || name) + ' - ' + countError, detail: countError });
        const requiredNames = Array.isArray(prop.items.required) ? prop.items.required : [];
        items.forEach((item: Record<string, any>, index: number) => {
          const row = item && typeof item === 'object' ? item : {};
          const rowContext = { ...data, ...context, ...row };
          for (const [key, child] of Object.entries(prop.items!.properties!)) {
            validateField(name + '.' + index + '.' + key, child, row[key], rowContext, requiredNames.includes(key));
          }
        });
        return;
      }
      const required = shouldRequireField(prop['x-required-when'], context, baseRequired);
      let key: string | undefined;
      let params: Record<string, number> | undefined;
      if (isEmpty(value)) {
        if (required) key = 'required';
      } else {
        const text = String(value);
        if (prop.type === 'number' || prop.type === 'integer') {
          const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
          if (!Number.isFinite(number) || (prop.type === 'integer' && !Number.isInteger(number))) key = 'number';
        }
        if (!key && prop.format === 'email' && !validateEmail(text).isValid) key = 'email';
        if (!key && prop.format && ['date', 'date-time', 'time'].includes(prop.format) &&
          !isValidDateValue(value, prop.format)) key = 'date';
        if (!key && prop.pattern) {
          try { if (!validatePattern(text, prop.pattern).isValid) key = 'pattern'; } catch { key = 'pattern'; }
        }
        if (!key && prop.minLength !== undefined && !validateMinLength(text, prop.minLength).isValid) { key = 'minLength'; params = { min: prop.minLength }; }
        if (!key && prop.maxLength !== undefined && !validateMaxLength(text, prop.maxLength).isValid) { key = 'maxLength'; params = { max: prop.maxLength }; }
        if (!key && prop.minimum !== undefined && !validateMin(Number(value), prop.minimum).isValid) { key = 'min'; params = { min: prop.minimum }; }
        if (!key && prop.maximum !== undefined && !validateMax(Number(value), prop.maximum).isValid) { key = 'max'; params = { max: prop.maximum }; }
        if (!key && prop['x-match-with'] &&
          !sameRecordValue(value, getFieldValue(context, prop['x-match-with']))) key = 'match';
      }
      if (key) {
        const message = translations?.[name]?.validation?.[key] || prop['x-error-message'] ||
          (key === 'match' ? 'Values must match.' : key === 'number' ? 'Enter a valid number.' : key === 'date' ? 'Enter a valid date or time.' :
            t(('validation.' + key) as Parameters<typeof t>[0], params));
        const label = translations?.[name]?.label || prop.title || name;
        errors.push({ fieldName: name, message: label + ' - ' + message, detail: message });
      }
    };
    for (const { settings } of collectCells(layout.rows)) {
      const name = settings.fieldName;
      if (!name || settings.controlType === 'hidden') continue;
      validateField(name, mergeWithSchema(schema.properties[name], settings), data[name], data,
        settings.required ?? requiredFields.includes(name));
    }
    return errors;
  }, [layout, schema, requiredFields, translations, t]);
  const errorsRef = useRef(getValidationErrors);
  errorsRef.current = getValidationErrors;

  const resetForm = useCallback(() => {
    cancelValidation();
    actionGeneration.current++;
    setActionError(undefined);
    const next = initialDataRef.current || createInitialData(schemaRef.current);
    dataRef.current = next;
    baselineRef.current = next;
    setFormData(next);
    setTouchedFields({});
    setFormErrors([]);
    setResetGeneration(generation => generation + 1);
  }, [cancelValidation]);

  const validationApiRef = useRef<() => Promise<boolean>>(async () => false);
  const validateAsync = async (): Promise<boolean> => {
    cancelValidation();
    setActionError(undefined);
    const controller = new AbortController();
    validationController.current = controller;
    const data = dataRef.current;
    const schemaErrors = errorsRef.current(data);
    try {
      const custom = schemaErrors.length ? [] : await Promise.all(
        (validationConfig.current.validators || []).map(validate => validate(data, { signal: controller.signal })),
      );
      if (controller.signal.aborted) return false;
      const errors = [...schemaErrors, ...externalValidation(Object.assign({}, ...custom))];
      setFormErrors(errors);
      return errors.length === 0 && externalValidation(validationConfig.current.externalErrors).length === 0;
    } catch {
      if (!controller.signal.aborted) setActionError('Validation could not be completed. Please try again.');
      return false;
    } finally {
      if (validationController.current === controller) validationController.current = null;
    }
  };
  validationApiRef.current = validateAsync;

  // Keep the exposed API valid for callers that retain the original handle.
  React.useEffect(() => {
    readyRef.current?.({
      getData: () => dataRef.current,
      getState: () => stateRef.current,
      reset: resetForm,
      validate: () => {
        const errors = errorsRef.current(dataRef.current);
        setFormErrors(errors);
        return errors.length === 0 && externalValidation(validationConfig.current.externalErrors).length === 0;
      },
      validateAsync: () => validationApiRef.current(),
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'view') return;

    if (validators?.length) {
      void validateAsync().then(valid => {
        if (valid) onSubmit?.(formatFormData(dataRef.current, schema));
      });
      return;
    }
    const errors = [...getValidationErrors(dataRef.current), ...externalValidation(externalErrors)];
    if (errors.length) {
      setFormErrors(getValidationErrors(dataRef.current));
      pendingFocus.current = errors[0].fieldName;
      return;
    }

    setFormErrors([]);
    const formatted = formatFormData(dataRef.current, schema);
    onSubmit?.(formatted);
  };

  const focusField = (name: string) => {
    const wrapper = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-wx-field]') || [])
      .find(element => element.dataset.wxField === name);
    const target = wrapper?.querySelector<HTMLElement>(
      'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [role="combobox"]:not([aria-disabled="true"]), [tabindex="0"]',
    );
    target?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    target?.focus();
  };
  useEffect(() => {
    if (pendingFocus.current) {
      focusField(pendingFocus.current);
      pendingFocus.current = undefined;
    }
  }, [formErrors]);

  const handleBtnClick = (btnName: string, btnType: string) => {
    if (btnType === 'submit') return;
    onBtnClick?.(btnName);
  };

  const isActionAvailable = (action: string, explicit: boolean) =>
    !!(actions && Object.prototype.hasOwnProperty.call(actions, action) && typeof actions[action] === 'function') ||
    (!explicit && !!onBtnClick);

  const runAction = (action: string, explicit = false) => {
    if (!isActionAvailable(action, explicit)) return;
    const generation = ++actionGeneration.current;
    setActionError(undefined);
    const handler = actions && Object.prototype.hasOwnProperty.call(actions, action) ? actions[action] : undefined;
    if (!handler) {
      onBtnClick?.(action);
      return;
    }
    try {
      Promise.resolve(handler(dataRef.current)).catch(() => {
        if (generation === actionGeneration.current) setActionError('Unable to complete action: ' + action);
      });
    } catch {
      setActionError('Unable to complete action: ' + action);
    }
  };

  const arrayErrorsFor = (path: string): Record<string, string> => Object.fromEntries(
    formErrors.filter(error => error.fieldName === path || error.fieldName.startsWith(path + '.'))
      .map(error => [error.fieldName === path ? '' : error.fieldName.slice(path.length + 1), error.detail]),
  );

  const renderObject = (name: string, property: JSONSchemaProperty, value: any,
    update: (value: any) => void, disabled: boolean, path: string,
    parentContext: Record<string, any>): React.ReactElement => {
    const object = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const context = { ...parentContext, ...object };
    const requiredNames = Array.isArray(property.required) ? property.required : [];
    return <fieldset className="wx-df-object" disabled={disabled}>
      <legend>{property.title || name}</legend>
      {Object.entries(property.properties || {}).map(([key, child]) => {
        if (child['x-component'] === 'hidden' || !shouldShowField(child['x-show-when'], context)) return null;
        const childPath = path + '.' + key;
        const childDisabled = disabled || shouldDisableField(child['x-disable-when'], context);
        const required = shouldRequireField(child['x-required-when'], context, requiredNames.includes(key));
        const change = (next: any) => update({ ...object, [key]: next });
        if (child.type === 'object' && child.properties && !getFieldRenderer(child['x-component'], renderers)) {
          return <React.Fragment key={key}>{renderObject(key, { ...child, readOnly: !!property.readOnly || !!child.readOnly }, object[key], change, childDisabled, childPath, context)}</React.Fragment>;
        }
        const translatedChild = { ...child, readOnly: !!property.readOnly || !!child.readOnly,
          ...(translations?.[childPath]?.label ? { title: translations[childPath].label } : {}) };
        const field = resolveField(key, translatedChild, object[key], change, required, childDisabled,
          formErrors.find(error => error.fieldName === childPath)?.detail, fetchOptions,
          translations?.[childPath]?.options, arrayErrorsFor(childPath), runAction, isActionAvailable, childPath, renderers, mode === 'view');
        return <div key={key} className="wx-df-object-field">
          <FieldLabel field={field} showLabel={field.showLabel} />
        </div>;
      })}
    </fieldset>;
  };

  const resolveCell = (cell: GridCell): FormFieldConfig | null => {
    const { settings } = cell;
    if (!settings.fieldName) return null;
    const schemaProp = schema.properties[settings.fieldName];
    const merged = mergeWithSchema(schemaProp, settings);

    // Apply field-level translations if provided
    if (translations && translations[settings.fieldName]) {
      const fieldTrans = translations[settings.fieldName];
      if (fieldTrans.label) merged.title = fieldTrans.label;
      if (fieldTrans.placeholder) merged['x-placeholder'] = fieldTrans.placeholder;
      if (fieldTrans.helpText) merged.description = fieldTrans.helpText;
      if (fieldTrans.validation?.required) merged['x-error-message'] = fieldTrans.validation.required;
      if ((fieldTrans as any).button) merged.title = (fieldTrans as any).button;
    }

    const isVisible = shouldShowField(merged['x-show-when'], formData);
    if (!isVisible) return null;
    if (isFormReadonly || mode === 'view') merged.readOnly = true;
    const treeConfig = merged['x-tree-config'];
    if (merged['x-component'] === 'tree' && treeConfig?.valueMode === 'leaves') {
      // A pending branch and a reset can both have an empty leaf value.
      merged['x-tree-config'] = {
        ...treeConfig,
        selectionResetKey: JSON.stringify([resetGeneration, treeConfig.selectionResetKey]),
      };
    }
    const isDisabled = settings.disabled || shouldDisableField(merged['x-disable-when'], formData);
    const baseRequired = settings.required ?? requiredFields.includes(settings.fieldName);
    const required = shouldRequireField(merged['x-required-when'], formData, baseRequired);
    const fieldError = formErrors.find(e => e.fieldName === settings.fieldName)?.detail;
    if (merged.type === 'object' && merged.properties && !getFieldRenderer(merged['x-component'], renderers)) {
      const name = settings.fieldName;
      return {
        name, label: merged.title || name, required, useFormFieldLabel: false,
        component: renderObject(name, merged, formData[name], value => handleChange(name, value), !!isDisabled, name, formData),
      };
    }
    const field = resolveField(
      settings.fieldName,
      merged,
      formData[settings.fieldName],
      (val) => handleChange(settings.fieldName!, val),
      required,
      isDisabled,
      fieldError,
      fetchOptions,
      translations?.[settings.fieldName]?.options,
      arrayErrorsFor(settings.fieldName),
      runAction,
      isActionAvailable,
      settings.fieldName,
      renderers,
      mode === 'view',
    );
    if (mode !== 'view' && fieldDependencies(merged).length) {
      const name = settings.fieldName;
      field.component = <DependentField name={name} property={merged} value={formData[name]}
        data={formData} onChange={value => handleChange(name, value)} required={required}
        disabled={!!isDisabled} error={fieldError} fetchOptions={fetchOptions}
        renderers={renderers}
        translations={translations?.[name]?.options} />;
    }
    return field;
  };

  /**
   * Type guard: validates that size is a valid column size (integer 1-12)
   */
  const isValidColumnSize = (size: unknown): size is number => {
    return (
      typeof size === 'number' &&
      Number.isInteger(size) &&
      size >= 1 &&
      size <= 12
    );
  };

  /**
   * Resolves column size using priority:
   * 1. If explicitly provided in FormLayout cell settings: return it if valid, otherwise 12
   * 2. If not explicitly provided, check schema property: return it if valid, otherwise 12
   * 3. If neither is provided, default to 12
   */
  const resolveColumnSize = (cell: GridCell): number => {
    const explicitSize = cell.settings['x-col-size'];

    // Priority 1: Check explicit cell settings
    // If present (even if invalid), do not fall back to schema
    if (explicitSize !== undefined) {
      return isValidColumnSize(explicitSize) ? explicitSize : 12;
    }

    // Priority 2: Check schema property (only if explicit size not provided)
    const schemaSize = cell.settings.fieldName
      ? schema.properties[cell.settings.fieldName]?.['x-col-size']
      : undefined;

    return isValidColumnSize(schemaSize) ? schemaSize : 12;
  };
  const columnStyle = (cell: GridCell): React.CSSProperties | undefined => {
    const size = cell.settings['x-col-size-sm'] ??
      (cell.settings.fieldName ? schema.properties[cell.settings.fieldName]?.['x-col-size-sm'] : undefined);
    return isValidColumnSize(size) ? { '--wx-df-mobile-span': size } as React.CSSProperties : undefined;
  };

  const renderCell = (cell: GridCell, index: number) => {
    if (cell.nestedGrid) {
      const colSize = resolveColumnSize(cell);
      return (
        <div key={index} className={`wx-df-col wx-df-col-${colSize}`} style={columnStyle(cell)}>
          {renderLayout(cell.nestedGrid, true)}
        </div>
      );
    }
    if (cell.settings.text && !cell.settings.fieldName) {
      const colSize = resolveColumnSize(cell);
      return (
        <div key={index} className={`wx-df-col wx-df-col-${colSize} ${cell.settings.cssClass || ''}`} style={columnStyle(cell)}>
          <div>{cell.settings.text}</div>
        </div>
      );
    }
    const field = resolveCell(cell);
    if (!field) return null;
    const colSize = resolveColumnSize(cell);
    // Reset component-local touched/error state when loading or resetting.
    // Tree keeps its expansion state and receives selectionResetKey separately.
    const name = cell.settings.fieldName;
    const isTree = cell.settings.controlType === 'tree' || (name && schema.properties[name]?.['x-component'] === 'tree');
    const fieldKey = isTree ? index : `${index}-${resetGeneration}`;
    if (cell.settings.controlType === 'hidden') {
      return <React.Fragment key={fieldKey}>{field.component}</React.Fragment>;
    }
    return (
      <div key={fieldKey} className={`wx-df-col wx-df-col-${colSize} ${cell.settings.cssClass || ''}`} style={columnStyle(cell)}
        onBlurCapture={(event) => {
          const name = cell.settings.fieldName;
          if (!name) return;
          const target = event.target as HTMLElement;
          const field = target.closest<HTMLElement>('[data-wx-field]');
          if (!field?.contains(event.relatedTarget as Node | null)) {
            const path = field?.dataset.wxField || name;
            setTouchedFields(previous => previous[path] ? previous : { ...previous, [path]: true });
          }
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          const belongsToField = (field: string) => field === name || field.startsWith(name + '.');
          const errors = getValidationErrors(dataRef.current).filter(item => belongsToField(item.fieldName));
          setFormErrors(previous => [...previous.filter(item => !belongsToField(item.fieldName)), ...errors]);
        }}>
        <FieldLabel field={field} showLabel={field.showLabel} />
      </div>
    );
  };

  const renderRow = (row: GridRow, rowIndex: number) => (
    <div key={row.settings?.rowId || rowIndex} className={`wx-df-row ${row.settings?.cssClass || ''}`}>
      {row.cells.map((cell, ci) => renderCell(cell, ci))}
    </div>
  );

  const renderButtons = () => {
    if (mode === 'view') return null;
    const buttons = layout.settings.buttons;
    if (!buttons?.length) return null;
    const align = layout.settings.buttonsAlignment || 'text-right';
    const justifyMap: Record<string, string> = { 'text-right': 'flex-end', 'text-left': 'flex-start', 'text-center': 'center' };
    return (
      <div className="wx-df-buttons" style={{ justifyContent: justifyMap[align] || 'flex-end' }}>
        {buttons.map((btn, i) => {
          // Apply translations for layout buttons
          const btnKey = `btn-${btn.label?.toLowerCase().replace(/\s+/g, '-')}`;
          const translatedLabel = (translations as any)?.[btnKey]?.button || btn.label;
          return (
            <Button 
              key={i} 
              type={btn.type || 'button'} 
              variant={btn.appearance === 'primary' ? 'primary' : 'outline'}
              onClick={() => handleBtnClick(btn.name, btn.type)}
              aria-label={translatedLabel}
            >
              {translatedLabel}
            </Button>
          );
        })}
      </div>
    );
  };

  const renderLayout = (l: FormLayout, isNested = false) => {
    // Ensure nested layouts also have default settings
    const layoutWithDefaults = {
      ...l,
      settings: { ...DEFAULT_LAYOUT_SETTINGS, ...l.settings },
    };
    
    const content = (
      <>
        {layoutWithDefaults.settings.infoText && <DismissibleInfo text={layoutWithDefaults.settings.infoText} dismissLabel={t('formBuilder.dismissInfo')} />}
        {layoutWithDefaults.rows.map((row, ri) => renderRow(row, ri))}
      </>
    );
    if (isNested && layoutWithDefaults.settings.fieldGroup) {
      return (
        <fieldset className={`wx-df-fieldset ${layoutWithDefaults.settings.cssClass || ''}`}>
          <legend className="wx-df-legend">{layoutWithDefaults.settings.fieldGroup}</legend>
          {content}
        </fieldset>
      );
    }
    return content;
  };

  const topButtons = layout.settings.buttonsPosition === 'top';
  const formLabel = layout.settings.fieldGroup || schema.title || 'Form';

  return (
    <form
      ref={formRef} 
      className={`wx-dynamic-form ${formClass} ${layout.settings.cssClass || ''}`} 
      onSubmit={handleSubmit} 
      onReset={(event) => { event.preventDefault(); resetForm(); }}
      noValidate
      aria-label={formLabel}
      data-testid={testId}
    >
      {actionError && <div role="alert" className="wx-df-action-error">{actionError}</div>}
      {showErrorSummary && formErrors.length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className="wx-df-form-errors"
        >
          <h3>{t('formBuilder.fixErrors')}</h3>
          <ul>
            {formErrors.map((error, i) => (
              <li key={i}>
                <a href={`#${error.fieldName}`} onClick={event => { event.preventDefault(); focusField(error.fieldName); }}>
                  {error.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {layout.settings.fieldGroup && (
        <fieldset className="wx-df-fieldset">
          <legend className="wx-df-legend">{layout.settings.fieldGroup}</legend>
          {layout.settings.infoText && <DismissibleInfo text={layout.settings.infoText} dismissLabel={t('formBuilder.dismissInfo')} />}
          {topButtons && renderButtons()}
          {layout.rows.map((row, ri) => renderRow(row, ri))}
          {!topButtons && renderButtons()}
        </fieldset>
      )}
      {!layout.settings.fieldGroup && (
        <>
          {layout.settings.infoText && <DismissibleInfo text={layout.settings.infoText} dismissLabel={t('formBuilder.dismissInfo')} />}
          {topButtons && renderButtons()}
          {layout.rows.map((row, ri) => renderRow(row, ri))}
          {!topButtons && renderButtons()}
        </>
      )}
    </form>
  );
}
