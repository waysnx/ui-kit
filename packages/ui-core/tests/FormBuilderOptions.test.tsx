import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Checkbox as CoreCheckbox } from "../src/components/Checkbox/Checkbox";
import { Radio as CoreRadio } from "../src/components/Radio/Radio";
import { Autocomplete as CoreAutocomplete } from "../src/components/Autocomplete/Autocomplete";

vi.mock("@waysnx/ui-core", () => ({
  Input: "Input",
  Currency: "Currency",
  Select: "Select",
  Checkbox: "Checkbox",
  Radio: "Radio",
  Switch: "Switch",
  Textarea: "Textarea",
  DatePicker: "DatePicker",
  DateRangePicker: "DateRangePicker",
  DateTimePicker: "DateTimePicker",
  TimePicker: "TimePicker",
  Autocomplete: "Autocomplete",
  FileUpload: "FileUpload",
  Hidden: "Hidden",
  Tree: "Tree",
  Link: "Link",
  HtmlEditor: "HtmlEditor",
  HtmlContent: "HtmlContent",
  Button: "Button",
  Slider: "Slider",
  SpeechToTextTextarea: "SpeechToTextTextarea",
  IFrame: "IFrame",
  Image: "Image",
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@waysnx/ui-i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { resolveField } from "../../ui-form-builder/src/DynamicField";
import { DynamicForm } from "../../ui-form-builder/src/DynamicForm";
import { FormArray } from "../../ui-form-builder/src/FormArray";
import { schemaToFormFields } from "../../ui-form-builder/src/SchemaRenderer";
import type { FormLayout, JSONSchema } from "../../ui-form-builder/src/types";

const resolve = (property: JSONSchema["properties"][string], value?: unknown) =>
  resolveField("field", property, value, vi.fn(), false);

afterEach(() => {
  cleanup();
});

Element.prototype.scrollIntoView = vi.fn();

describe("schema-driven option component resolution", () => {
  it("defaults enum and numeric enum fields to Select without choosing Radio", () => {
    const field = resolve({ type: "string", enum: ["active", "inactive"] });
    expect(field.component.type).toBe("Select");
    expect(field.component.props.options).toEqual([
      { label: "active", value: "active" },
      { label: "inactive", value: "inactive" },
    ]);

    const numericField = resolve({ type: "number", enum: [1, 2] });
    expect(numericField.component.type).toBe("Select");
    expect(numericField.component.props.options[0].value).toBe(1);
  });

  it("uses static options and flat x-data before enum", () => {
    expect(resolve({
      type: "string",
      options: [{ label: "Active", value: "active" }],
    }).component.type).toBe("Select");

    const precedenceField = resolve({
      type: "string",
      "x-data": [{ label: "From data", value: "data" }],
      enum: ["enum"],
    });
    expect(precedenceField.component.props.options).toEqual([{ label: "From data", value: "data" }]);
  });

  it("renders explicitly selected components even without option data", () => {
    expect(resolve({ type: "string", "x-component": "select" }).component.type).toBe("Select");
    expect(resolve({ type: "string", "x-component": "radio" }).component.type).toBe("Radio");
    expect(resolve({ type: "array", "x-component": "checkbox-group" }).component.type).toBe("Checkbox");
    expect(resolve({ type: "array", "x-component": "multiselect" }).component.type).toBe("Select");
    expect(resolve({ type: "string", "x-component": "autocomplete" }).component.type).toBe("Autocomplete");
  });

  it("allows explicitly configured top-level enum MultiSelect", () => {
    const field = resolve({ type: "string", enum: ["one", "two"], "x-component": "multiselect" }, ["one"]);
    expect(field.component.type).toBe("Select");
    expect(field.component.props.multiple).toBe(true);
    expect(field.component.props.preserveValueType).toBe(true);
  });

  it("preserves explicit array Autocomplete fields", () => {
    const field = resolve({ type: "array", "x-component": "autocomplete", "x-data": [{ label: "One", value: "one" }] });
    expect(field.component.type).toBe("Autocomplete");
  });

  it("infers MultiSelect for selectable arrays and preserves array value mode", () => {
    const field = resolve({
      type: "array",
      items: { type: "string", enum: ["one", "two"] },
    }, ["one"]);
    expect(field.component.type).toBe("Select");
    expect(field.component.props.multiple).toBe(true);
    expect(field.component.props.value).toEqual(["one"]);
  });

  it("passes translations to the resolved option source", () => {
    const field = resolveField(
      "state",
      { type: "string", enum: ["active", "inactive"] },
      undefined,
      vi.fn(),
      false,
      false,
      undefined,
      undefined,
      { active: "Activo" },
    );
    expect(field.component.props.options).toEqual([
      { label: "Activo", value: "active" },
      { label: "inactive", value: "inactive" },
    ]);
  });

  it("preserves option source translation precedence and enum label levels", () => {
    const optionsField = resolveField(
      "state",
      {
        type: "string",
        options: [{ label: "Option label", value: "option" }],
        "x-data": [{ label: "Data label", value: "data" }],
        enum: ["enum"],
      },
      undefined,
      vi.fn(),
      false,
      false,
      undefined,
      undefined,
      { option: "Translated option" },
    );
    expect(optionsField.component.props.options).toEqual([{ label: "Translated option", value: "option" }]);

    const parentLabels = resolve({
      type: "array",
      "x-enum-labels": ["Parent label"],
      items: { type: "string", enum: ["one"] },
    });
    expect(parentLabels.component.props.options[0].label).toBe("Parent label");

    const itemLabels = resolve({
      type: "array",
      items: { type: "string", enum: ["one"], "x-enum-labels": ["Item label"] },
    });
    expect(itemLabels.component.props.options[0].label).toBe("Item label");
  });
  it("passes xref configuration and the supplied fetch callback to option components", () => {
    const fetchOptions = vi.fn(async () => [{ id: 7, name: "Seven" }]);
    const field = resolve({
      type: "string",
      "x-xref-url": "/statuses",
      "x-xref-id-prop": "id",
      "x-xref-display-prop": "name",
    });

    expect(field.component.type).toBe("Select");
    expect(field.component.props.fetchOptions).toBeUndefined();

    const explicit = resolveField(
      "field",
      {
        type: "string",
        "x-component": "radio",
        "x-xref-url": "/statuses",
        "x-xref-id-prop": "id",
        "x-xref-display-prop": "name",
      },
      undefined,
      vi.fn(),
      false,
      false,
      undefined,
      fetchOptions,
    );
    expect(explicit.component.type).toBe("Radio");
    expect(explicit.component.props.fetchOptions).toBe(fetchOptions);
    expect(explicit.component.props.xrefIdProp).toBe("id");
    expect(explicit.component.props.xrefDisplayProp).toBe("name");
  });

  it("passes xref callbacks through schema-only and nested FormArray rendering", () => {
    const fetchOptions = vi.fn(async () => [{ id: "1", name: "One" }]);
    const schema: JSONSchema = {
      type: "object",
      properties: {
        state: {
          type: "string",
          "x-xref-url": "/states",
          "x-xref-id-prop": "id",
          "x-xref-display-prop": "name",
        },
        rows: {
          type: "array",
          items: {
            type: "object",
            properties: {
              status: { type: "string", "x-component": "select" },
            },
          },
        },
      },
    };

    const fields = schemaToFormFields(schema, {}, vi.fn(), fetchOptions);
    expect(fields[0].component.type).toBe("Select");
    expect(fields[0].component.props.fetchOptions).toBe(fetchOptions);

    const nested = resolveField("rows", schema.properties.rows, [], vi.fn(), false, false, undefined, fetchOptions);
    expect(nested.component.type).toBe(FormArray);
    expect(nested.component.props.fetchOptions).toBe(fetchOptions);
  });

  it("does not let selectable data override an explicit non-option component", () => {
    const field = resolve({
      type: "string",
      enum: ["one", "two"],
      "x-component": "input",
    });
    expect(field.component.type).toBe("Input");
  });

  it("keeps boolean inference on Switch even when unrelated option data is present", () => {
    const field = resolve({ type: "boolean", enum: ["yes", "no"] });
    expect(field.component.type).toBe("Switch");
  });

  it("keeps boolean checkboxes in single-value mode", () => {
    const field = resolve({ type: "boolean", "x-component": "checkbox" }, true);
    expect(field.component.type).toBe("Checkbox");
    expect(field.component.props.checked).toBe(true);
    expect(field.component.props.groupLabel).toBeUndefined();
  });

  it("loads and selects actual xref options for Radio, Checkbox Group, and Autocomplete", async () => {
    const user = userEvent.setup();

    const radioChange = vi.fn();
    const radioFetch = vi.fn(async () => [{ id: "r1", name: "Radio One" }]);
    render(
      <CoreRadio
        name="radio"
        fetchOptions={radioFetch}
        xrefUrl="/radio-xref"
        xrefIdProp="id"
        xrefDisplayProp="name"
        onChange={radioChange}
      />,
    );
    await waitFor(() => expect(radioFetch).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("radio", { name: "Radio One" }));
    expect(radioChange).toHaveBeenCalledWith("r1");
    cleanup();

    const checkboxChange = vi.fn();
    const checkboxFetch = vi.fn(async () => [{ id: "c1", name: "Checkbox One" }]);
    render(
      <CoreCheckbox
        groupLabel="Permissions"
        options={[]}
        value={[]}
        fetchOptions={checkboxFetch}
        xrefUrl="/checkbox-xref"
        xrefIdProp="id"
        xrefDisplayProp="name"
        onChange={checkboxChange}
      />,
    );
    expect(document.querySelector("fieldset")).not.toBeNull();
    await waitFor(() => expect(checkboxFetch).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("checkbox", { name: "Checkbox One" }));
    expect(checkboxChange).toHaveBeenCalledWith(["c1"]);
    cleanup();

    const autocompleteChange = vi.fn();
    const autocompleteFetch = vi.fn(async () => [{ id: "a1", name: "Autocomplete One" }]);
    render(
      <CoreAutocomplete
        ariaLabel="Assignee"
        fetchOptions={autocompleteFetch}
        xrefUrl="/autocomplete-xref"
        xrefIdProp="id"
        xrefDisplayProp="name"
        onChange={autocompleteChange}
      />,
    );
    await waitFor(() => expect(autocompleteFetch).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox", { name: "Assignee" }));
    await user.click(screen.getByRole("option", { name: "Autocomplete One" }));
    expect(autocompleteChange).toHaveBeenCalledWith("Autocomplete One");
  });
});

describe("DynamicForm option layout integration", () => {
  const formLayout = (controlType: string, settings: Record<string, unknown> = {}): FormLayout => ({
    rows: [{ cells: [{ settings: { fieldName: "state", controlType, ...settings } }] }],
    settings: { buttons: [] },
  });

  it("merges layout options into a normal string schema field", () => {
    const schema: JSONSchema = { type: "object", properties: { state: { type: "string" } } };
    const { container } = render(
      <DynamicForm
        schema={schema}
        formLayout={formLayout("select", {
          inputType: "text",
          "x-placeholder": "Choose a state",
          options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ],
        })}
      />,
    );

    expect(container.querySelector("Select")).not.toBeNull();
    expect(container.querySelector("Input")).toBeNull();
  });

  it("does not let layout input suppress enum inference", () => {
    const schema: JSONSchema = {
      type: "object",
      properties: { state: { type: "string", enum: ["active", "inactive"] } },
    };
    const { container } = render(
      <DynamicForm schema={schema} formLayout={formLayout("input", { inputType: "text" })} />,
    );

    expect(container.querySelector("Select")).not.toBeNull();
    expect(container.querySelector("Input")).toBeNull();
  });

  it("preserves schema readonly when layout readonly is false", () => {
    const schema: JSONSchema = {
      type: "object",
      properties: { state: { type: "string", enum: ["active"], readOnly: true } },
    };
    const { container } = render(
      <DynamicForm schema={schema} formLayout={formLayout("select", { readonly: false })} />,
    );

      expect(container.querySelector("output")).not.toBeNull();
      expect(container.querySelector("Select")).toBeNull();
  });
  it("keeps schema x-component ahead of layout controlType", () => {
    const schema: JSONSchema = {
      type: "object",
      properties: { state: { type: "string", "x-component": "radio" } },
    };
    const { container } = render(
      <DynamicForm schema={schema} formLayout={formLayout("select")} />,
    );

    expect(container.querySelector("Radio")).not.toBeNull();
    expect(container.querySelector("Select")).toBeNull();
  });

  it("maps checkbox-group layout controls for array fields", () => {
    const schema: JSONSchema = {
      type: "object",
      properties: { state: { type: "array", items: { type: "string" } } },
    };
    const { container } = render(
      <DynamicForm schema={schema} formLayout={formLayout("checkbox-group")} />,
    );

    expect(container.querySelector("Checkbox")).not.toBeNull();
  });
});
