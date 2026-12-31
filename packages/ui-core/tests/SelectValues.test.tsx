import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Select } from "../src/components/Select/Select";
import { DynamicForm } from "../../ui-form-builder/src/DynamicForm";
import { DEFAULT_LAYOUT_SETTINGS } from "../../ui-form-builder/src/types";
import { schemaToFormFields } from "../../ui-form-builder/src/SchemaRenderer";

vi.mock("@waysnx/ui-i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(() => {
  cleanup();
});

describe("Select option value types", () => {
  it.each([false, true])("reflects external value changes (multiple=%s)", async multiple => {
    const options = [{ label: "One", value: 1 }, { label: "Two", value: 2 }];
    const view = (id: number) => (
      <Select options={options} preserveValueType multiple={multiple}
        value={multiple ? [id] : id} onChange={() => {}} />
    );
    const { rerender } = render(view(1));
    const control = screen.getByRole("combobox");
    if (multiple) {
      await userEvent.setup().click(control);
      const checked = (name: string) =>
        (screen.getByRole("checkbox", { name }) as HTMLInputElement).checked;
      expect(checked("One")).toBe(true);
      expect(checked("Two")).toBe(false);
      rerender(view(2));
      expect(checked("One")).toBe(false);
      expect(checked("Two")).toBe(true);
      return;
    }
    expect(control.textContent).toContain("One");
    rerender(view(2));
    expect(control.textContent).toContain("Two");
    expect(control.textContent).not.toContain("One");
  });

  it("emits numeric scalar values as strings by default", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select options={[{ label: "One", value: 1 }]} onChange={onChange} />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "One" }));

    expect(onChange).toHaveBeenCalledWith("1");
  });

  it("emits numeric MultiSelect values as string arrays by default", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select multiple options={[{ label: "One", value: 1 }]} onChange={onChange} />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("checkbox", { name: "One" }));

    expect(onChange).toHaveBeenCalledWith(["1"]);
  });

  it("preserves numeric scalar values when preserveValueType is enabled", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select preserveValueType options={[{ label: "One", value: 1 }]} onChange={onChange} />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "One" }));

    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("preserves numeric MultiSelect values when preserveValueType is enabled", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select preserveValueType multiple options={[{ label: "One", value: 1 }]} onChange={onChange} />);

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("checkbox", { name: "One" }));

    expect(onChange).toHaveBeenCalledWith([1]);
  });

  it("keeps numeric and string IDs distinct in typed mode", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Select
        preserveValueType
        multiple
        options={[{ label: "Number One", value: 1 }, { label: "String One", value: "1" }]}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("checkbox", { name: "Number One" }));
    await user.click(screen.getByRole("checkbox", { name: "String One" }));

    expect(onChange).toHaveBeenLastCalledWith([1, "1"]);
  });

  it("uses the same value contract for Select All", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Select preserveValueType multiple showSelectAll options={[{ label: "One", value: 1 }, { label: "Two", value: 2 }]} onChange={onChange} />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("checkbox", { name: "Select all options" }));

    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });

  it("supports custom placeholders", () => {
    render(<Select placeholder="Choose a value" options={[]} />);
    expect(screen.getByText("Choose a value")).toBeTruthy();
  });

  it("does not open or change when disabled", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select disabled multiple options={[{ label: "One", value: 1 }]} onChange={onChange} />);

    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.keyboard("{Enter}");

    expect(screen.queryByRole("checkbox", { name: "One" })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes an open dropdown when disabled becomes true", async () => {
    const user = userEvent.setup();
    const view = render(<Select options={[{ label: "One", value: "one" }]} />);

    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: "One" })).toBeTruthy();

    view.rerender(<Select disabled options={[{ label: "One", value: "one" }]} />);
    expect(screen.queryByRole("option", { name: "One" })).toBeNull();
  });

  it("maps dynamic xref IDs as strings by default", async () => {
    const onChange = vi.fn();
    const fetchOptions = vi.fn(async () => [{ id: 7, name: "Seven" }]);
    const user = userEvent.setup();
    render(
      <Select
        options={[]}
        onChange={onChange}
        fetchOptions={fetchOptions}
        xrefUrl="/string-options"
        xrefIdProp="id"
        xrefDisplayProp="name"
      />,
    );

    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Seven" }));

    expect(onChange).toHaveBeenCalledWith("7");
  });

  it("maps dynamic xref IDs as numbers in typed MultiSelect mode", async () => {
    const onChange = vi.fn();
    const fetchOptions = vi.fn(async () => [{ id: 8, name: "Eight" }]);
    const user = userEvent.setup();
    render(
      <Select
        preserveValueType
        multiple
        options={[]}
        onChange={onChange}
        fetchOptions={fetchOptions}
        xrefUrl="/typed-multi-options"
        xrefIdProp="id"
        xrefDisplayProp="name"
      />,
    );

    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("checkbox", { name: "Eight" }));

    expect(onChange).toHaveBeenCalledWith([8]);
  });

  it("maps dynamic xref IDs as numbers in typed mode", async () => {
    const onChange = vi.fn();
    const fetchOptions = vi.fn(async () => [{ id: 7, name: "Seven" }]);
    const user = userEvent.setup();
    render(
      <Select
        preserveValueType
        options={[]}
        onChange={onChange}
        fetchOptions={fetchOptions}
        xrefUrl="/typed-options"
        xrefIdProp="id"
        xrefDisplayProp="name"
      />,
    );

    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Seven" }));

    expect(onChange).toHaveBeenCalledWith(7);
  });

  it("selects typed numeric values, submits them, and resets to defaults in DynamicForm", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    let formApi: { reset: () => void } | undefined;
    const schema = {
      type: "object" as const,
      properties: {
        score: { type: "number", title: "Score", enum: [1, 2], default: 1 },
        tags: { type: "array", title: "Tags", items: { type: "number", enum: [1, 2] }, default: [1] },
      },
    };
    const formLayout = {
      rows: [
        { cells: [{ settings: { fieldName: "score", controlType: "select" } }] },
        { cells: [{ settings: { fieldName: "tags", controlType: "multiselect" } }] },
      ],
      settings: {
        ...DEFAULT_LAYOUT_SETTINGS,
        buttons: [{ label: "Submit", name: "submit", type: "submit" as const, appearance: "primary" }],
      },
    };

    render(
      <DynamicForm
        schema={schema}
        formLayout={formLayout}
        onSubmit={onSubmit}
        onFormReady={(api) => { formApi = api; }}
      />,
    );

    const comboboxes = screen.getAllByRole("combobox");
    await user.click(comboboxes[0]);
    await user.click(screen.getByRole("option", { name: "2" }));
    await user.click(comboboxes[1]);
    await user.click(screen.getByRole("checkbox", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSubmit).toHaveBeenCalledWith({ score: 2, tags: [1, 2] });

    formApi?.reset();
    await waitFor(() => expect(screen.getAllByRole("combobox")[0].textContent).toContain("1"));
    await user.click(screen.getAllByRole("combobox")[1]);
    const resetOne = screen.getByRole("checkbox", { name: "1" }) as HTMLInputElement;
    const resetTwo = screen.getByRole("checkbox", { name: "2" }) as HTMLInputElement;
    expect(resetOne.checked).toBe(true);
    expect(resetTwo.checked).toBe(false);
  });

  it("loads layout-only xref options, submits typed values, and does not refetch on unrelated changes", async () => {
    const user = userEvent.setup();
    const fetchOptions = vi.fn(async () => [{ id: 1, name: "Open" }]);
    const onSubmit = vi.fn();
    const schema = {
      type: "object" as const,
      properties: {
        state: { type: "string", title: "State" },
        note: { type: "string", title: "Note" },
      },
    };
    const formLayout = {
      rows: [
        { cells: [{ settings: { fieldName: "state", controlType: "select", "x-xref-url": "/layout-states", "x-xref-id-prop": "id", "x-xref-display-prop": "name" } }] },
        { cells: [{ settings: { fieldName: "note", controlType: "input" } }] },
      ],
      settings: { ...DEFAULT_LAYOUT_SETTINGS, buttons: [{ label: "Submit", name: "submit", type: "submit" as const }] },
    };

    render(<DynamicForm schema={schema} formLayout={formLayout} fetchOptions={fetchOptions} onSubmit={onSubmit} />);
    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Open" }));
    await user.type(screen.getByRole("textbox"), "note");

    expect(fetchOptions).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(onSubmit).toHaveBeenCalledWith({ state: 1, note: "note" });
  });

  it("renders xref options through SchemaRenderer", async () => {
    const user = userEvent.setup();
    const fetchOptions = vi.fn(async () => [{ id: "schema-1", name: "Schema option" }]);
    const onChange = vi.fn();
    const fields = schemaToFormFields(
      {
        type: "object",
        properties: {
          state: { type: "string", "x-xref-url": "/schema-states", "x-xref-id-prop": "id", "x-xref-display-prop": "name" },
        },
      },
      {},
      onChange,
      fetchOptions,
    );

    render(fields[0].component);
    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Schema option" }));
    expect(onChange).toHaveBeenCalledWith("state", "schema-1");
  });

  it("loads and submits nested FormArray xref options", async () => {
    const user = userEvent.setup();
    const fetchOptions = vi.fn(async () => [{ id: "nested-1", name: "Nested option" }]);
    const onSubmit = vi.fn();
    const schema = {
      type: "object" as const,
      properties: {
        rows: {
          type: "array",
          items: {
            type: "object",
            properties: {
              status: { type: "string", "x-xref-url": "/nested-statuses", "x-xref-id-prop": "id", "x-xref-display-prop": "name" },
            },
          },
        },
      },
    };
    const formLayout = {
      rows: [{ cells: [{ settings: { fieldName: "rows", controlType: "input" } }] }],
      settings: { ...DEFAULT_LAYOUT_SETTINGS, buttons: [{ label: "Submit", name: "submit", type: "submit" as const }] },
    };

    render(<DynamicForm schema={schema} formData={{ rows: [{}] }} formLayout={formLayout} fetchOptions={fetchOptions} onSubmit={onSubmit} />);
    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Nested option" }));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSubmit).toHaveBeenCalledWith({ rows: [{ status: "nested-1" }] });
  });

  it("prevents readonly Select and MultiSelect interaction", async () => {
    const schema = {
      type: "object" as const,
      properties: {
        state: { type: "string", enum: ["open"], readOnly: true },
        tags: { type: "array", items: { type: "string", enum: ["one"] }, readOnly: true },
      },
    };
    const formLayout = {
      rows: [
        { cells: [{ settings: { fieldName: "state", controlType: "select" } }] },
        { cells: [{ settings: { fieldName: "tags", controlType: "multiselect" } }] },
      ],
      settings: DEFAULT_LAYOUT_SETTINGS,
    };

    render(<DynamicForm schema={schema} formLayout={formLayout} />);
    expect(screen.getByLabelText("State").tagName).toBe("OUTPUT");
    expect(screen.getByLabelText("Tags").tagName).toBe("OUTPUT");
    expect(screen.queryByRole("combobox")).toBeNull();

    expect(screen.queryByRole("option", { name: "open" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "one" })).toBeNull();
  });
});
