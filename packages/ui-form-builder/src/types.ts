import React from 'react';

export type OptionValue = string | number;
/** A form record whose field values must be narrowed before use. */
export type FormValues = Record<string, unknown>;

export interface FormOption {
  label: string;
  value: OptionValue;
}

export type FetchOptions = (url: string) => Promise<any[]>;

export interface JSONSchemaProperty {
  type: string;
  title?: string;
  description?: string;
  enum?: OptionValue[];
  format?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  required?: boolean | string[]; // boolean for field-level, string[] for object-level
  default?: any;
  items?: JSONSchemaProperty;
  properties?: Record<string, JSONSchemaProperty>;
  contentMediaType?: string;
  readOnly?: boolean;

  // Component selection
  'x-component'?: string;
  'x-tree-config'?: Pick<import('@waysnx/ui-core').TreeProps,
    'selectionMode' | 'selectionResetKey' | 'cascadeSelection' | 'selectableOnlyLeaves' | 'defaultExpandAll' |
    'defaultExpandedKeys' | 'expandOnClick' | 'showExpandAll' | 'showLines' | 'showIcons' |
    'searchable' | 'searchPlaceholder' | 'maxHeight' | 'size' | 'emptyMessage' | 'noResultsMessage'
  > & { valueMode?: 'nodes' | 'ids' | 'leaves' };

  // Data & options
  options?: FormOption[];
  'x-data'?: any;
  'x-enum-labels'?: string[];
  'x-xref-url'?: string;
  'x-depends-on'?: string | string[];
  'x-xref-id-prop'?: string;
  'x-xref-display-prop'?: string;

  // Button properties
  'x-button-variant'?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  'x-button-type'?: 'submit' | 'button' | 'reset';
  'x-button-action'?: string;

  // Display
  'x-placeholder'?: string;
  'x-show-label'?: boolean;
  'x-error-message'?: string;
  'x-validate-on'?: 'blur' | 'change';
  'x-match-with'?: string;
  'x-col-size'?: number;
  'x-col-size-sm'?: number;

  // Masking properties
  'x-mask'?: boolean | string;
  'x-thousand-separator'?: string;
  'x-decimal-separator'?: string;
  'x-decimal-scale'?: number;

  // Currency properties
  'x-currency-symbol'?: string;
  'x-currency-position'?: 'start' | 'end';
  'x-precision'?: number;

  // FileUpload properties
  'x-accept'?: string;
  'x-file-size'?: number;
  'x-file-format'?: 'blob' | 'binary';
  'x-show-file-preview'?: boolean;
  'x-skip-file-upload-btn'?: boolean;
  'x-browse-button-text'?: string;
  'x-show-last-modified'?: boolean;

  // FormArray properties
  'x-can-add'?: boolean;
  'x-can-delete'?: boolean;
  'x-can-reorder'?: boolean;
  'x-add-button-title'?: string;
  'x-delete-button-title'?: string;
  'x-min-items'?: number;
  'x-max-items'?: number;

  // Layout for options (radio, checkbox)
  'x-columns'?: number;

  // Textarea rows
  'x-rows'?: number;

  // Searchable select
  'x-searchable'?: boolean;

  // Date/Time formats
  'x-date-format'?: string;
  'x-time-format'?: string;

  // Accessibility
  'x-aria-label'?: string;
  'x-aria-described-by'?: string;

  // IFrame
  'x-src'?: string;
  'x-title'?: string;
  'x-height'?: number | string;
  'x-sandbox'?: string;

  // Image
  'x-alt'?: string;
  'x-caption'?: string;
  'x-fit'?: 'cover' | 'contain' | 'fill' | 'none';
  'x-rounded'?: boolean | 'full';
  'x-width'?: number | string;

  // Link
  'x-href'?: string;
  'x-target'?: '_blank' | '_self' | '_parent' | '_top';

  // Conditional logic
  'x-show-when'?: ControlCondition[];
  'x-disable-when'?: ControlCondition[];
  'x-required-when'?: ControlCondition[];

  'x-value'?: string;
  'x-show-past-dates'?: boolean;
  'x-show-future-dates'?: boolean
}

export interface ControlCondition {
  name: string;
  value?: unknown;
  operator?: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'notEmpty' | 'isEmpty';
}

export interface JSONSchema {
  type: 'object';
  /** Optional WaysNX form schema format version. Unversioned schemas remain supported. */
  'x-schema-version'?: '1';
  title?: string;
  properties: Record<string, JSONSchemaProperty>;
  required?: string[];
}

type SchemaType<V> = NonNullable<V> extends string ? 'string' :
  NonNullable<V> extends number ? 'number' | 'integer' :
  NonNullable<V> extends boolean ? 'boolean' :
  NonNullable<V> extends readonly unknown[] ? 'array' :
  NonNullable<V> extends object ? 'object' : string;

export type TypedSchemaProperty<V> = Omit<JSONSchemaProperty, 'type' | 'default' | 'enum' | 'properties' | 'items'> & {
  type: SchemaType<V>;
  default?: V;
  enum?: Array<Extract<V, OptionValue>>;
  properties?: NonNullable<V> extends object ? { [K in keyof NonNullable<V>]: TypedSchemaProperty<NonNullable<V>[K]> } : never;
  items?: NonNullable<V> extends readonly (infer Item)[] ? TypedSchemaProperty<Item> : never;
};

export type TypedJSONSchema<T extends object> = Omit<JSONSchema, 'properties' | 'required'> & {
  properties: { [K in keyof T]-?: TypedSchemaProperty<T[K]> };
  required?: Array<keyof T & string>;
};

export interface FormFieldConfig {
  name: string;
  label: string;
  component: React.ReactElement;
  required: boolean;
  useFormFieldLabel: boolean;
  showLabel?: boolean;
  error?: string;
  description?: string;
  path?: string;
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: string;
  };
}

/** Props supplied to an application-registered field component. */
export interface CustomFieldProps {
  name: string;
  path: string;
  label: string;
  property: JSONSchemaProperty;
  value: unknown;
  onChange: (value: unknown) => void;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  error?: string;
}
export type FieldRendererRegistry = Record<string, React.ComponentType<CustomFieldProps>>;

// ---- Layout types for DynamicForm ----

export interface CellSettings {
  fieldName?: string;
  title?: string;
  controlType?: string;
  inputType?: string;
  'x-button-type'?: 'submit' | 'button' | 'reset';
  'x-button-variant'?: JSONSchemaProperty['x-button-variant'];
  'x-button-action'?: string;
  'x-col-size'?: number;
  'x-col-size-sm'?: number;
  'x-columns'?: number;
  'x-rows'?: number;
  'x-enum-labels'?: string[];
  'x-data'?: any;
  options?: FormOption[];
  'x-xref-url'?: string;
  'x-depends-on'?: string | string[];
  'x-xref-id-prop'?: string;
  'x-xref-display-prop'?: string;
  'x-placeholder'?: string;
  'x-show-label'?: boolean;
  'x-searchable'?: boolean;
  required?: boolean;
  readonly?: boolean;
  disabled?: boolean;
  pattern?: string;
  patternType?: string;
  text?: string;
  cssClass?: string;
  cssClasses?: string;
  infoText?: string;
}

export interface GridCell {
  settings: CellSettings;
  nestedGrid?: FormLayout;
}

export interface RowSettings {
  rowId?: string;
  cssClass?: string;
}

export interface GridRow {
  cells: GridCell[];
  settings?: RowSettings;
}

export interface LayoutButton {
  label: string;
  name: string;
  type: 'submit' | 'button' | 'reset';
  appearance?: string;
  pattern?: string;
  cssClasses?: string;
}

export interface LayoutSettings {
  path?: string;
  method?: string;
  cssClass?: string;
  fieldGroup?: string;
  infoText?: string;
  buttonsPosition?: 'top' | 'bottom';
  buttonsAlignment?: 'text-left' | 'text-right' | 'text-center';
  buttons?: LayoutButton[];
}

export interface FormLayout {
  rows: GridRow[];
  settings: LayoutSettings;
  childForms?: Record<string, any>;
}

/** Default settings for FormLayout - use this to ensure all required properties are set */
export const DEFAULT_LAYOUT_SETTINGS: LayoutSettings = {
  buttonsPosition: 'bottom',
  buttonsAlignment: 'text-right',
  buttons: [],
};
