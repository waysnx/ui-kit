# @waysnx/ui-form-builder

> 🤖 **AI agents & LLMs:** See **LLM.md** (shipped with this package) for a structured integration guide — DynamicForm, JSON Schema to form, conditional logic, and form arrays.

Schema-driven form builder from WaysNX — renders forms from JSON Schema using `@waysnx/ui-core` components.

## Installation

```bash
npm install @waysnx/ui-form-builder
```

Requires `react` and `react-dom` (>=18) and `@waysnx/ui-core` as peer dependencies. `@waysnx/ui-form-builder` renders its fields using `@waysnx/ui-core` controls, so install both.

## Overview

`@waysnx/ui-form-builder` is a functional library rather than a component catalog. It takes a JSON Schema (and a FormLayout) and renders a working form from it, handling field resolution, layout, conditional logic, and submission. This lets applications describe forms as data instead of hand-wiring individual inputs.

## Exports

- `DynamicForm` — the primary component that renders a form from a schema and layout
- `FormArray` — repeatable field-group rendering
- `resolveField` — resolves a schema field to its rendered control
- `schemaToFormFields` — converts a JSON Schema into form field definitions
- Conditional-logic helpers: `evaluateCondition`, `evaluateConditions`, `shouldShowField`, `shouldDisableField`, `shouldRequireField`
- Types: `JSONSchema`, `JSONSchemaProperty`, `FormFieldConfig`, `ControlCondition`, `FormLayout`, `DynamicFormProps`, `FormArrayProps`, and related layout types

See the documentation site for the complete, authoritative API reference.

## Usage

```tsx
import { DynamicForm, DEFAULT_LAYOUT_SETTINGS } from "@waysnx/ui-form-builder";
import type { JSONSchema, FormLayout } from "@waysnx/ui-form-builder";

const schema: JSONSchema = {
  type: "object",
  properties: {
    firstName: { type: "string", title: "First Name" },
    lastName: { type: "string", title: "Last Name" },
  },
};

const layout: FormLayout = {
  rows: [
    {
      cells: [
        { settings: { fieldName: "firstName", controlType: "input", inputType: "text", "x-col-size": 6 } },
        { settings: { fieldName: "lastName", controlType: "input", inputType: "text", "x-col-size": 6 } },
      ],
    },
  ],
  settings: {
    ...DEFAULT_LAYOUT_SETTINGS,
    buttons: [{ label: "Submit", name: "submit", type: "submit", appearance: "primary" }],
  },
};

export function Example() {
  return (
    <DynamicForm
      schema={schema}
      formLayout={layout}
      onSubmit={(data) => console.log(data)}
    />
  );
}
```

## Column Layout

Forms use a 12-column grid layout. Control field width using the `x-col-size` property (1–12). **Fields must belong to the same FormLayout row to appear side by side.**

### Setting column sizes

Column sizes can be specified at two levels:

1. **Schema-level** — in the `x-col-size` property of a schema property
2. **FormLayout-level** — in the cell's `x-col-size` setting

FormLayout cell settings take precedence over schema values.

### Valid column sizes

`x-col-size` must be an integer from 1 to 12. Explicit invalid values such as 0, 13, 4.5, -1 and null default to 12 (full width). If the FormLayout value is undefined or not provided, the schema value is used when valid; otherwise, the size defaults to 12.

**Examples:**

- Schema defines `x-col-size: 6`, layout doesn't specify → field uses 6 columns
- Schema defines `x-col-size: 6`, layout specifies `x-col-size: 4` → field uses 4 columns (layout wins)
- Schema doesn't define `x-col-size`, layout specifies `x-col-size: 8` → field uses 8 columns
- Schema doesn't define `x-col-size`, layout specifies invalid `x-col-size: 13` → field defaults to 12
- Neither schema nor layout specifies size → field defaults to 12 (full width)

### Same-row placement

Fields in the same FormLayout row are laid out horizontally. When the total column size is below 12, the remaining space is left unused. When the total equals 12, the fields and their gaps occupy the full row. When the total exceeds 12, fields wrap onto the next line.

```tsx
const layout = {
  rows: [
    {
      cells: [
        { settings: { fieldName: "firstName", "x-col-size": 6 } },
        { settings: { fieldName: "lastName", "x-col-size": 6 } },
      ],
    },
  ],
  // ...
};
```

Both fields appear side by side with equal widths, accounting for the 1rem gap between them.

### Nested grids and column sizing

Nested grids (field groups) also respect column sizing:

```tsx
{
  settings: { "x-col-size": 6 },
  nestedGrid: {
    rows: [ /* ... */ ],
    settings: { fieldGroup: "Personal Information" },
  },
}
```

Multiple nested grids with appropriate sizes can appear side by side in the same row.

## Documentation

Full API and schema reference: https://uikit.waysnx.tech
