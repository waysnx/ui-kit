import type { FormLayout, JSONSchema } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function validLayout(value: unknown): boolean {
  return isRecord(value) && Array.isArray(value.rows) && value.rows.every(row =>
    isRecord(row) && Array.isArray(row.cells) && row.cells.every(cell =>
      isRecord(cell) && isRecord(cell.settings) &&
      (cell.nestedGrid === undefined || validLayout(cell.nestedGrid))));
}

/** Parse at the component boundary so invalid configuration cannot crash rendering. */
export function parseFormConfig(schemaInput: unknown, layoutInput: unknown):
  { schema: JSONSchema; layout?: FormLayout; error?: never } | { error: string } {
  let schema: unknown;
  let layout: unknown;
  try {
    schema = typeof schemaInput === 'string' ? JSON.parse(schemaInput) : schemaInput;
  } catch {
    return { error: 'Invalid form schema JSON.' };
  }
  if (!isRecord(schema) || schema.type !== 'object' || !isRecord(schema.properties) ||
    !Object.values(schema.properties).every(property => isRecord(property) && typeof property.type === 'string') ||
    (schema.required !== undefined && (!Array.isArray(schema.required) ||
      !schema.required.every(name => typeof name === 'string')))) {
    return { error: 'Invalid form schema. Expected an object schema with properties.' };
  }
  if (layoutInput !== undefined) {
    try {
      layout = typeof layoutInput === 'string' ? JSON.parse(layoutInput) : layoutInput;
    } catch {
      return { error: 'Invalid form layout JSON.' };
    }
    if (!validLayout(layout)) return { error: 'Invalid form layout. Expected rows with cells and settings.' };
  }
  return { schema: schema as unknown as JSONSchema, layout: layout as FormLayout | undefined };
}
