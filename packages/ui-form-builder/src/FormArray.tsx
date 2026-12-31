import React, { useCallback, useRef } from 'react';
import { Button } from '@waysnx/ui-core';
import type { JSONSchema, JSONSchemaProperty, FetchOptions, FieldRendererRegistry } from './types';
import { getFieldRenderer, resolveField } from './DynamicField';
import { FieldLabel } from './FieldLabel';
import { shouldShowField, shouldDisableField, shouldRequireField } from './conditionalLogic';
import './FormArray.css';

export interface FormArrayProps {
  /** Display label for the array section */
  label?: string;
  /** JSON Schema for each item in the array */
  itemSchema: JSONSchema;
  /** Current array value */
  value?: Record<string, any>[];
  /** Called when array data changes */
  onChange?: (value: Record<string, any>[]) => void;
  /** Show add button (default: true) */
  canAdd?: boolean;
  /** Show delete buttons (default: true) */
  canDelete?: boolean;
  canReorder?: boolean;
  /** Custom add button text */
  addButtonTitle?: string;
  /** Custom delete button text */
  deleteButtonTitle?: string;
  /** Minimum number of items */
  minItems?: number;
  /** Maximum number of items */
  maxItems?: number;
  /** Read-only mode */
  disabled?: boolean;
  readOnly?: boolean;
  /** CSS class name */
  className?: string;
  /** Test ID for targeting the root element in tests */
  testId?: string;
  /** Fetches dynamic xref options for nested option-based fields. */
  fetchOptions?: FetchOptions;
  /** Validation messages keyed by item index and field name, e.g. "0.name". */
  errors?: Record<string, string>;
  onButtonClick?: (action: string, explicit?: boolean) => void;
  isActionAvailable?: (action: string, explicit: boolean) => boolean;
  path?: string;
  renderers?: FieldRendererRegistry;
}

export function createEmptyItem(schema: JSONSchema): Record<string, any> {
  const item: Record<string, any> = {};
  Object.entries(schema.properties).forEach(([key, prop]) => {
    if (prop.default !== undefined) {
      item[key] = prop.default;
    } else if (prop.type === 'boolean') {
      item[key] = false;
    } else if (prop.type === 'number' || prop.type === 'integer') {
      item[key] = undefined;
    } else if (prop.type === 'array') {
      item[key] = [];
    } else if (prop.type === 'object' && prop.properties) {
      item[key] = createEmptyItem({ type: 'object', properties: prop.properties });
    } else {
      item[key] = '';
    }
  });
  return item;
}

export function FormArray({
  label,
  itemSchema,
  value = [],
  onChange,
  canAdd = true,
  canDelete = true,
  canReorder = false,
  addButtonTitle = 'Add',
  deleteButtonTitle = 'Remove',
  minItems = 0,
  maxItems,
  disabled = false,
  readOnly = false,
  className,
  testId,
  fetchOptions,
  errors,
  onButtonClick,
  isActionAvailable,
  path: parentPath = '',
  renderers,
}: FormArrayProps) {
  // Render the controlled value exactly as supplied. Minimum counts constrain removal.
  const items = value;
  const keys = useRef(new WeakMap<object, number>());
  const nextKey = useRef(0);
  const itemKey = (item: object, index: number) => {
    if (!item || typeof item !== 'object') return 'invalid-' + index;
    let key = keys.current.get(item);
    if (key === undefined) {
      key = nextKey.current++;
      keys.current.set(item, key);
    }
    return key;
  };

  const handleAdd = useCallback(() => {
    if (maxItems !== undefined && items.length >= maxItems) return;
    const newItems = [...items, createEmptyItem(itemSchema)];
    onChange?.(newItems);
  }, [items, itemSchema, maxItems, onChange]);

  const handleRemove = useCallback((index: number) => {
    if (items.length <= minItems) return;
    const newItems = items.filter((_, i) => i !== index);
    onChange?.(newItems);
  }, [items, minItems, onChange]);

  const handleItemChange = useCallback((index: number, fieldName: string, fieldValue: any) => {
    const newItems = items.map((item, i) => {
      if (i !== index) return item;
      const updated = { ...item, [fieldName]: fieldValue };
      const key = itemKey(item, index);
      if (typeof key === 'number') keys.current.set(updated, key);
      return updated;
    });
    onChange?.(newItems);
  }, [items, onChange]);

  const moveItem = (index: number, destination: number) => {
    if (disabled || readOnly || destination < 0 || destination >= items.length) return;
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(destination, 0, item);
    onChange?.(next);
  };

  const requiredFields = itemSchema.required || [];
  const canRemove = canDelete && items.length > minItems && !disabled && !readOnly;
  const canAddMore = canAdd && (maxItems === undefined || items.length < maxItems) && !disabled && !readOnly;

  const renderFields = (properties: Record<string, JSONSchemaProperty>, requiredNames: string[],
    item: Record<string, any>, context: Record<string, any>, update: (key: string, value: any) => void,
    path: string, locked = readOnly): React.ReactNode => Object.entries(properties).map(([fieldName, property]) => {
    const fieldPath = path + fieldName;
    if (property['x-component'] === 'hidden' || !shouldShowField(property['x-show-when'], context)) return null;
    const fieldDisabled = disabled || shouldDisableField(property['x-disable-when'], context);
    const required = shouldRequireField(property['x-required-when'], context, requiredNames.includes(fieldName));
    if (property.type === 'object' && property.properties && !getFieldRenderer(property['x-component'], renderers)) {
      const object = item?.[fieldName] && typeof item[fieldName] === 'object' ? item[fieldName] : {};
      return <fieldset key={fieldName} disabled={fieldDisabled}>
        <legend>{property.title || fieldName}</legend>
        {renderFields(property.properties, Array.isArray(property.required) ? property.required : [],
          object, { ...context, ...object }, (key, value) => update(fieldName, { ...object, [key]: value }),
          fieldPath + '.', locked || !!property.readOnly)}
      </fieldset>;
    }
    const nestedErrors = Object.fromEntries(Object.entries(errors || {})
      .filter(([key]) => key.startsWith(fieldPath + '.'))
      .map(([key, value]) => [key.slice(fieldPath.length + 1), value]));
    if (errors?.[fieldPath]) nestedErrors[''] = errors[fieldPath];
    const field = resolveField(fieldName, { ...property, readOnly: locked || property.readOnly }, item?.[fieldName], value => update(fieldName, value),
      required, fieldDisabled, errors?.[fieldPath], fetchOptions, undefined, nestedErrors, onButtonClick, isActionAvailable,
      parentPath ? parentPath + '.' + fieldPath : fieldPath, renderers);
    return <div key={fieldName}>
      <FieldLabel field={field} showLabel={field.showLabel}
        labelClass="wx-form-array-field-label" requiredClass="wx-form-array-required" />
    </div>;
  });

  return (
    <div className={`wx-form-array ${className || ''}`} role="region" aria-label={label || "Form array"} data-testid={testId}>
      {label && (
        <div className="wx-form-array-label">{label}</div>
      )}

      {items.map((item, index) => (
        <fieldset key={itemKey(item, index)} className="wx-form-array-fieldset" aria-label={`${label || 'Item'} ${index + 1} of ${items.length}`}>
          <legend className="wx-form-array-legend">
            #{index + 1}
          </legend>

          <div className="wx-form-array-fields">
            {renderFields(itemSchema.properties, requiredFields, item, item || {},
              (key, value) => handleItemChange(index, key, value), index + '.')}
          </div>

          {canReorder && !disabled && !readOnly && <div className="wx-form-array-remove">
            <Button type="button" variant="outline" disabled={index === 0}
              aria-label={`Move ${label || 'item'} ${index + 1} up`} onClick={() => moveItem(index, index - 1)}>Move up</Button>
            <Button type="button" variant="outline" disabled={index === items.length - 1}
              aria-label={`Move ${label || 'item'} ${index + 1} down`} onClick={() => moveItem(index, index + 1)}>Move down</Button>
          </div>}

          {canRemove && (
            <div className="wx-form-array-remove">
              <Button
                variant="destructive"
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Remove ${label || 'item'} ${index + 1}`}
              >
                {deleteButtonTitle}
              </Button>
            </div>
          )}
        </fieldset>
      ))}
      {errors?.[''] && <span role="alert">{errors['']}</span>}

      {canAddMore && (
        <div className="wx-form-array-add">
          <Button
            variant="primary"
            type="button"
            onClick={handleAdd}
            aria-label={`Add new ${label || 'item'}`}
          >
            + {addButtonTitle}
          </Button>
        </div>
      )}

      {maxItems !== undefined && (
        <div className="wx-form-array-count" aria-live="polite" aria-atomic="true">
          {items.length} / {maxItems} items
        </div>
      )}
    </div>
  );
}
