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

## Option-based fields

Selectable fields use these static data sources in this order:

1. `options`
2. flat selectable `x-data`
3. `enum` or `items.enum`

`options` and flat `x-data` entries use `{ label, value }`. Enum values may be strings or numbers, and `x-enum-labels` supplies labels without changing the stored values. Hierarchical `x-data` is reserved for an explicit `tree` component.

Component resolution is independent from option resolution. The priority is schema `x-component`, layout `controlType`, automatic inference from selectable data, then the schema type/format. A scalar selectable field defaults to `Select`; an array with selectable data defaults to a multi-select `Select`. Radio is never selected automatically based on option count.

```tsx
const schema: JSONSchema = {
  type: "object",
  properties: {
    state: {
      type: "string",
      title: "State / Province",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
    tags: {
      type: "array",
      items: { type: "string", enum: ["ui", "api"] },
      "x-component": "multiselect",
    },
    approval: {
      type: "string",
      enum: ["yes", "no"],
      "x-component": "radio",
    },
  },
};
```

Supported explicit option components are `select`, `radio`, `checkbox-group` (or `checkbox` for an array), `multiselect`, and `autocomplete`. Option-based components remain selected when their option list is empty or loading. A boolean `checkbox` remains a single boolean control. Checkbox groups and multiselects use array values; Select and Radio use scalar values. Numeric option values remain numeric.

The standalone ui-core Select emits strings and string arrays by default. Form-builder Select and MultiSelect fields opt into typed values with `preserveValueType`, so numeric IDs remain numbers and numeric/string IDs remain distinct. `x-placeholder` is passed to Select, MultiSelect, and Autocomplete. Autocomplete keeps its existing label-based `onChange` contract, so selecting an xref item returns the display label rather than the xref ID.

### Dynamic xref options

Pass the same callback used by the underlying ui-core controls through `DynamicForm`. The form builder does not add API endpoints or authentication behavior.

```tsx
<DynamicForm
  schema={schema}
  formLayout={layout}
  fetchOptions={async (url) => {
    const response = await fetch(url);
    return response.json();
  }}
/>
```

Configure the schema or layout cell with `x-xref-url`, `x-xref-id-prop`, and `x-xref-display-prop`:

```tsx
const schema = {
  type: "object",
  properties: {
    country: {
      type: "string",
      "x-xref-url": "/countries",
      "x-xref-id-prop": "id",
      "x-xref-display-prop": "name",
    },
  },
};
```

Layout settings can provide `options`, `x-data`, `x-enum-labels`, xref properties, `x-placeholder`, and `x-searchable` when the schema property does not contain them. Schema `x-component` always wins over layout `controlType`; for example, a schema Radio remains Radio when its layout cell says `select`. Layout-only `controlType: "select"` therefore works for a normal string field without an enum.

The static precedence above determines the options passed to a control. When xref settings and a fetch callback are also present, existing ui-core behavior remains component-specific: Select/MultiSelect loads xref data, while Radio, Checkbox Group, and Autocomplete load xref data when the static list is empty.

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

## Tree fields

Set `x-component` to `tree` and supply nested `x-data` using unique string or numeric values, names and optional child `options`. Existing schemas submit the updated hierarchy. Use `x-tree-config.valueMode` of `ids` for selected IDs or `leaves` for leaf IDs. Use an array schema for checkboxes and multiple selection and a scalar schema for single selection. Set the field default or form data for edit and reset values.

```json
{
  "type": "array",
  "items": { "type": "number" },
  "default": [1],
  "x-component": "tree",
  "x-data": [{ "value": 0, "name": "Users", "options": [
    { "value": 1, "name": "View" }, { "value": 2, "name": "Edit" }
  ] }],
  "x-tree-config": { "valueMode": "leaves", "searchable": true, "showExpandAll": true }
}
```

Use `readOnly` to allow browsing without editing. JSON configuration covers selection, expansion, search and presentation.

### Selection values in DynamicForm

| `x-tree-config.valueMode` | Submitted field value |
|---|---|
| `nodes` (default) | Updated hierarchy with checked flags after a change |
| `ids` | One ID for single selection or an array including fully checked branches for cascading checkboxes |
| `leaves` | Array of leaf IDs for checkbox or multiple selection. Parent bulk checking remains available in checkbox mode. |

For the example above, selecting Users checks View and Edit. The field submits `[1, 2]` with `leaves` or `[0, 1, 2]` with `ids`. To prevent direct branch selection, add `"selectableOnlyLeaves": true`. For a single department use a scalar field with `"selectionMode": "single"` and `"valueMode": "ids"`.

The supported JSON settings inside `x-tree-config` are grouped below.

- Selection options include `valueMode`, `selectionMode`, `cascadeSelection` and `selectableOnlyLeaves`.
- For a lazy Tree in `leaves` mode, calling `reset()` on the API exposed by `onFormReady` automatically clears pending branch checks, even when the value is already `[]`. For a separate field reset, change `x-tree-config.selectionResetKey` (string or number) with the field value. Keep the key stable during ordinary updates.
- Expansion options include `defaultExpandAll`, `defaultExpandedKeys`, `expandOnClick` and `showExpandAll`.
- Display options include `showLines`, `showIcons`, `maxHeight` and `size`.
- Search and messages use `searchable`, `searchPlaceholder`, `emptyMessage` and `noResultsMessage`.

String icons render as text. For React icons, custom rendering, row action callbacks or lazy loading, use the standalone Tree. See **Components / DynamicForm / Tree Permissions** in Storybook.
# DynamicForm submitted values

DynamicForm preserves boolean and array values on submission, including
`false`, `true`, empty strings and null array entries. Numeric schema fields
submit finite numeric strings as numbers. Empty numeric inputs retain their
empty value.

Date pickers accept stored `YYYY-MM-DD` values and submit dates in that local
calendar format. Date-time pickers submit selected dates as UTC ISO 8601
strings. Time pickers submit local `HH:mm:ss` values. Date-range picker
selections submit a pair of local date strings or nulls. Display formats
configured through `x-date-format` and `x-time-format` affect the controls.
Invalid stored date, date-time and time values block submission and show a
field error. Required fields treat whitespace-only strings as empty.
# Custom DynamicForm layout loading

Pass a stable `loadFormLayout` function to load a layout from your own service.
It receives the layout ID and an abort signal, and returns a schema with an
optional layout. Changing the ID or unmounting aborts the previous request.

```tsx
import { DynamicForm, type FormLayoutLoader } from '@waysnx/ui-form-builder';

const loadFormLayout: FormLayoutLoader = async (id, { signal }) => {
  const response = await fetch('/api/forms/' + encodeURIComponent(id), { signal });
  if (!response.ok) throw new Error('Unable to load form');
  return response.json();
};

<DynamicForm formLayoutId="customer" loadFormLayout={loadFormLayout} />;
```

Without an override, the existing WaysNX layout endpoint is used.

## Dependent dropdowns

A dropdown can depend on another field by referencing its name in an
`x-xref-url` template. Values are URL encoded. Changing the parent clears
the child and its descendants.

```json
{
  "country": { "type": "string", "title": "Country" },
  "city": {
    "type": "string",
    "title": "City",
    "x-component": "select",
    "x-xref-url": "/api/cities/{country}",
    "x-xref-id-prop": "id",
    "x-xref-display-prop": "name"
  }
}
```

Use `x-depends-on` with a field name or array of names when the URL
does not contain a placeholder for every dependency. Remaining names
are appended as query parameters. The dropdown stays disabled until
all dependencies have values. A custom `fetchOptions` can be supplied
to DynamicForm. Parent changes also notify `onFieldChange` for cleared
fields with the updated form data.

## Nested objects and conditional fields

Object properties with a `properties` schema render as a fieldset. Nested
edits preserve the other properties and submit as JSON objects. Object-level
`required` lists apply to their children. Numeric values and dates are
formatted recursively on submission.

```json
{
  "type": "object",
  "properties": {
    "address": {
      "type": "object",
      "title": "Address",
      "required": ["street"],
      "properties": {
        "street": { "type": "string", "title": "Street" },
        "kind": { "type": "string", "title": "Kind" },
        "code": {
          "type": "string",
          "title": "Delivery code",
          "x-show-when": [{ "name": "kind", "value": "delivery" }]
        }
      }
    }
  }
}
```

Conditions in an object can reference sibling fields by name or root fields.
Use dotted paths such as `address.kind` to reference nested values from
elsewhere in the form. Hidden fields are skipped during validation and their
values are retained. `x-disable-when` and `x-required-when` use the same
lookup rules.

## DynamicForm arrays of objects

For an array whose `items` schema is an object, DynamicForm renders a
FormArray with add and remove controls. Use `minItems` and `maxItems`
or the existing `x-min-items` and `x-max-items` settings. The
`x-` settings take precedence. `x-can-add` and `x-can-delete` control
the buttons. New forms initialize the minimum number of rows. When
providing `formData`, its actual rows are displayed and item limits are
checked during validation.

Required fields in `items.required` are validated per row, including
nested objects. Hidden fields skip validation. Removing a row preserves
the remaining input instances. Submitted row values are formatted using
their item schemas.

## DynamicForm custom buttons

Set `x-component` to `button` and `x-button-action` to the action name.
Register explicit actions in the `actions` prop. Each handler receives the
current form data. Unknown actions are disabled with an explanation.
Rejected handlers display an error without submitting the form.
Buttons without an explicit action retain the `onBtnClick` field-name
fallback. Layout cells with `controlType: "button"`
also accept `x-button-action`, `x-button-type` and `x-button-variant`.

Use `x-button-type: "submit"` to run normal validation and submission.
Use `x-button-type: "reset"` to reset the form to its initial data.
Layout buttons continue to use their `name` for `onBtnClick`.
Disabled buttons do not dispatch actions.

```tsx
<DynamicForm schema={schema} actions={{ preview: data => showPreview(data) }} />
```

## DynamicForm field labels

DynamicForm associates visible labels with input, textarea and autocomplete
controls using unique IDs. Select controls use an accessible label association.
Set `x-show-label: false` to hide the external field label while retaining
the control's accessible name. Controls with their own inline labels,
such as checkboxes and switches, retain those labels.

Use `title` for the displayed field name, `translations[fieldName].label`
for a translated label, and `x-aria-label` for an explicit accessible name.
Nested translation keys use dotted paths such as `address.street`.

## DynamicForm read-only mode

Set `isFormReadonly` to lock the form, use schema `readOnly: true` to
lock a field, or layout `readonly: true` to lock a cell. A layout cannot
override a schema's read-only setting with `false`.

Text inputs remain focusable and selectable where native read-only
is supported. Static choice fields display their selected labels as text.
Other interactive controls are disabled when they cannot
represent a read-only value. Trees remain available for browsing and
expansion while selection and editing are locked. External data updates
and form reset remain available.

## Responsive DynamicForm layouts

Column sizes (`x-col-size`, 1-12) retain their configured widths above
768px. At viewport widths of 768px and below, columns stack by default.
Set `x-col-size-sm` in a schema property or layout cell to override the
mobile span. Layout cell settings take precedence, including in nested
grids. FormArray fields also fit the available width,
and form buttons wrap when space is limited.

See the Column Layout and Nested Grid Layout DynamicForm stories to
preview the layout at different viewport widths.

## DynamicForm value types

The package exports `FormValues` for records whose values are `unknown`.
Consumers can narrow values before reading them:

```ts
import type { FormValues } from '@waysnx/ui-form-builder';

function readName(values: FormValues): string {
  return typeof values.name === 'string' ? values.name : '';
}
```

For typed consumers, provide a type argument and a `TypedJSONSchema`.
Field-change arguments form a discriminated tuple so the field name narrows
the value type. Draft numeric fields may contain numeric strings or an empty
string, and date controls may return Date objects. Submit callbacks receive
formatted values. Existing untyped calls retain their compatibility defaults.

```tsx
type Employee = { name: string; age: number };
const schema: TypedJSONSchema<Employee> = {
  type: 'object',
  properties: { name: { type: 'string' }, age: { type: 'integer' } },
};
<DynamicForm<Employee> schema={schema} onSubmit={employee => save(employee)} />;
```

Nested schema and condition structures are checked when the form is parsed.
Run the strict consumer fixtures with `tsc -p tsconfig.type-tests.json`
from the Form Builder package.

For repeating rows, set `x-can-reorder: true` to show move controls.
Validation follows the rows after a move.
# Custom validation

DynamicForm accepts form-level `validators` and externally managed `errors`.
Each validator receives the current draft and an abort signal, and returns a
field-path-to-message map or a promise of one. Return an empty map when valid.

```tsx
<DynamicForm
  schema={schema}
  validators={[data => data.password === data.confirm ? {} : { confirm: 'Passwords must match' }]}
  errors={serverErrors}
  onSubmit={save}
/>
```

Submission waits for custom validation. Editing, resetting or unmounting aborts
pending validation. Clear server errors through the `errors` prop when they
are resolved. The form handle's `validate()` checks schema and external errors
synchronously. Use `await validateAsync()` to include custom validators.
# Dirty and touched state

Use `onStateChange` to observe `{ isDirty, dirtyFields, touchedFields }`, or
read the latest rendered state through `onFormReady`'s `getState()` handle.
Dirty fields are top-level keys whose values differ from the initial record.
Touched fields use field paths and are marked when focus leaves a field.
Resetting or loading a different record clears touched state and establishes
the new dirty-state baseline.
# Custom field renderers

Pass a `renderers` map to DynamicForm to render an `x-component` name with
an application component. Registered names take precedence over built-ins.
Unregistered names retain the existing built-in resolution behavior.

```tsx
import type { CustomFieldProps } from '@waysnx/ui-form-builder';

function ColorField({ value, onChange, disabled, label }: CustomFieldProps) {
  return <input type="color" aria-label={label} value={String(value || '#000000')}
    disabled={disabled} onChange={event => onChange(event.target.value)} />;
}

<DynamicForm schema={schema} renderers={{ color: ColorField }} />
// Set "x-component": "color" on the schema property.
```

Renderers receive the field path, schema property, value, change handler,
required, disabled, readOnly and error state. Provide accessible labels and
error associations in custom controls. Read-only and disabled fields reject
changes through the supplied handler. Registries also apply to nested fields
and array rows.
# Schema diagnostics

Schemas may declare `"x-schema-version": "1"`. Existing unversioned schemas
remain supported. Unsupported versions and invalid validation rules produce a
form-level error with the affected path.

Use `onSchemaWarning` to receive non-blocking diagnostics for unregistered
component names and undeclared required fields. Without a callback, warnings
are logged in development. Register custom components through `renderers`.
The exported `getFormSchemaDiagnostics` also checks a typed schema directly.
# View mode and matching fields

Set `mode="view"` to display values as text and hide form actions.
Use `"x-match-with": "password"` on a confirmation field to require its
value to match the named field. Nested objects and array rows resolve sibling
field names in their local context.
