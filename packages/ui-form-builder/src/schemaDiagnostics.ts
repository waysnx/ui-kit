import type { FieldRendererRegistry, JSONSchema, JSONSchemaProperty } from './types';

export interface FormSchemaDiagnostic {
  path: string;
  message: string;
  severity: 'error' | 'warning';
}

const builtInComponents = new Set([
  'hidden', 'button', 'tree', 'link', 'html-editor', 'htmlEditor', 'html-content',
  'iframe', 'image', 'speech-to-text-textarea', 'speechToTextTextarea',
  'date-range-picker', 'dateRange', 'textarea', 'slider', 'select', 'radio',
  'checkbox', 'checkbox-group', 'multiselect', 'autocomplete', 'auto-complete', 'switch',
  'toggle', 'file-upload', 'html',
]);
const operators = new Set(['==', '!=', '>', '<', '>=', '<=', 'notEmpty', 'isEmpty']);

/** Inspect a structurally parsed schema for unsupported settings and likely mistakes. */
export function getFormSchemaDiagnostics(schema: JSONSchema, renderers?: FieldRendererRegistry): FormSchemaDiagnostic[] {
  const issues: FormSchemaDiagnostic[] = [];
  const add = (path: string, message: string, severity: FormSchemaDiagnostic['severity'] = 'error') =>
    issues.push({ path, message, severity });
  const version = schema['x-schema-version'];
  if (version !== undefined && version !== '1') add('x-schema-version', 'Unsupported form schema version. Expected "1".');

  const checkRequired = (required: unknown, properties: Record<string, JSONSchemaProperty>, path: string) => {
    if (!Array.isArray(required)) return;
    for (const name of required) {
      if (!Object.prototype.hasOwnProperty.call(properties, name)) {
        add(path + 'required', 'Required field "' + name + '" is not declared in properties.', 'warning');
      }
    }
  };
  const visit = (property: JSONSchemaProperty, path: string) => {
    const component = property['x-component'];
    if (component !== undefined && (typeof component !== 'string' || !component.trim())) {
      add(path + '.x-component', 'Expected a non-empty component name.');
    } else if (component && !builtInComponents.has(component) &&
      !Object.prototype.hasOwnProperty.call(renderers || {}, component)) {
      add(path + '.x-component', 'Unknown component "' + component + '". Register a renderer or check the name.', 'warning');
    }
    if (property['x-match-with'] !== undefined &&
      (typeof property['x-match-with'] !== 'string' || !property['x-match-with'].trim())) {
      add(path + '.x-match-with', 'Expected a non-empty field path.');
    }
    if (property.pattern !== undefined) {
      try {
        if (typeof property.pattern !== 'string') throw new Error();
        new RegExp(property.pattern);
      } catch { add(path + '.pattern', 'Expected a valid regular expression.'); }
    }
    for (const key of ['minLength', 'maxLength', 'minItems', 'maxItems', 'minimum', 'maximum'] as const) {
      const value = property[key];
      if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) ||
        (key !== 'minimum' && key !== 'maximum' && (!Number.isInteger(value) || value < 0)))) {
        add(path + '.' + key, 'Expected a valid ' + (key === 'minimum' || key === 'maximum' ? 'number.' : 'non-negative integer.'));
      }
    }
    for (const [min, max] of [['minLength', 'maxLength'], ['minItems', 'maxItems'], ['minimum', 'maximum']] as const) {
      if (property[min] !== undefined && property[max] !== undefined && property[min]! > property[max]!) {
        add(path + '.' + max, 'Must be greater than or equal to ' + min + '.');
      }
    }
    for (const key of ['x-show-when', 'x-disable-when', 'x-required-when'] as const) {
      const conditions = (property as unknown as Record<string, unknown>)[key];
      if (!Array.isArray(conditions)) continue;
      conditions.forEach((condition, index) => {
        if (typeof condition.name !== 'string' || !condition.name.trim() ||
          (condition.operator !== undefined && !operators.has(condition.operator))) {
          add(path + '.' + key + '.' + index, 'Expected a field name and supported condition operator.');
        }
      });
    }
    if (property.properties) {
      checkRequired(property.required, property.properties, path + '.');
      for (const [key, child] of Object.entries(property.properties)) visit(child, path + '.' + key);
    }
    if (property.items) visit(property.items, path + '.items');
  };
  checkRequired(schema.required, schema.properties, '');
  for (const [key, property] of Object.entries(schema.properties)) visit(property, key);
  return issues;
}
