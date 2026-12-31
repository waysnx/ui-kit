import type { FieldRendererRegistry, FormLayout, JSONSchema } from './types';
import { getFormSchemaDiagnostics, type FormSchemaDiagnostic } from './schemaDiagnostics';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function validProperty(value: unknown, ancestors = new Set<object>()): boolean {
  if (!isRecord(value) || typeof value.type !== 'string' || ancestors.has(value)) return false;
  if (value['x-xref-url'] !== undefined && typeof value['x-xref-url'] !== 'string') return false;
  const dependencies = value['x-depends-on'];
  if (dependencies !== undefined && typeof dependencies !== 'string' &&
    !(Array.isArray(dependencies) && dependencies.every(name => typeof name === 'string'))) return false;
  if (value.required !== undefined && typeof value.required !== 'boolean' &&
    !(Array.isArray(value.required) && value.required.every(name => typeof name === 'string'))) return false;
  for (const key of ['x-show-when', 'x-disable-when', 'x-required-when']) {
    const conditions = value[key];
    if (conditions !== undefined && (!Array.isArray(conditions) ||
      !conditions.every(condition => isRecord(condition) && typeof condition.name === 'string'))) return false;
  }
  const next = new Set(ancestors).add(value);
  if (value.properties !== undefined && (!isRecord(value.properties) ||
    !Object.values(value.properties).every(child => validProperty(child, next)))) return false;
  return value.items === undefined || validProperty(value.items, next);
}

function invalidPropertyPath(value: unknown, path: string, ancestors = new Set<object>()): string {
  if (!isRecord(value) || ancestors.has(value)) return path;
  const next = new Set(ancestors).add(value);
  if (isRecord(value.properties)) {
    for (const [key, child] of Object.entries(value.properties)) {
      if (!validProperty(child, next)) return invalidPropertyPath(child, path + '.' + key, next);
    }
  }
  if (value.items !== undefined && !validProperty(value.items, next)) {
    return invalidPropertyPath(value.items, path + '.items', next);
  }
  return path;
}

function validLayout(value: unknown, ancestors = new Set<object>()): boolean {
  if (!isRecord(value) || ancestors.has(value)) return false;
  if (value.settings !== undefined && !isRecord(value.settings)) return false;
  if (isRecord(value.settings) && value.settings.buttons !== undefined &&
    (!Array.isArray(value.settings.buttons) || !value.settings.buttons.every(button =>
      isRecord(button) && typeof button.name === 'string' && typeof button.label === 'string' &&
      ['button', 'submit', 'reset'].includes(String(button.type))))) return false;
  const next = new Set(ancestors).add(value);
  return Array.isArray(value.rows) && value.rows.every(row =>
    isRecord(row) && (row.settings === undefined || isRecord(row.settings)) && Array.isArray(row.cells) && row.cells.every(cell =>
      isRecord(cell) && isRecord(cell.settings) &&
      (cell.settings.fieldName === undefined || typeof cell.settings.fieldName === 'string') &&
      (cell.nestedGrid === undefined || validLayout(cell.nestedGrid, next))));
}

/** Parse at the component boundary so invalid configuration cannot crash rendering. */
export function parseFormConfig(schemaInput: unknown, layoutInput: unknown, renderers?: FieldRendererRegistry):
  { schema: JSONSchema; layout?: FormLayout; warnings: FormSchemaDiagnostic[]; error?: never } | { error: string } {
  let schema: unknown;
  let layout: unknown;
  try {
    schema = typeof schemaInput === 'string' ? JSON.parse(schemaInput) : schemaInput;
  } catch {
    return { error: 'Invalid form schema JSON.' };
  }
  if (isRecord(schema) && isRecord(schema.properties)) {
    for (const [key, property] of Object.entries(schema.properties)) {
      if (!validProperty(property)) return { error: 'Invalid form schema at ' + invalidPropertyPath(property, key) + '.' };
    }
  }
  if (!isRecord(schema) || schema.type !== 'object' || !isRecord(schema.properties) ||
    (schema.required !== undefined && (!Array.isArray(schema.required) ||
      !schema.required.every(name => typeof name === 'string')))) {
    return { error: 'Invalid form schema. Expected an object schema with properties.' };
  }
  const diagnostics = getFormSchemaDiagnostics(schema as unknown as JSONSchema, renderers);
  const error = diagnostics.find(issue => issue.severity === 'error');
  if (error) return { error: 'Invalid form schema at ' + error.path + ': ' + error.message };
  if (layoutInput !== undefined) {
    try {
      layout = typeof layoutInput === 'string' ? JSON.parse(layoutInput) : layoutInput;
    } catch {
      return { error: 'Invalid form layout JSON.' };
    }
    if (!validLayout(layout)) return { error: 'Invalid form layout. Expected rows with cells and settings.' };
  }
  return { schema: schema as unknown as JSONSchema, layout: layout as FormLayout | undefined,
    warnings: diagnostics.filter(issue => issue.severity === 'warning') };
}
