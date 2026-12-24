import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Checkbox } from "../src/components/Checkbox/Checkbox";

vi.mock("@waysnx/ui-i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(() => {
  cleanup();
});

describe("Checkbox group empty-option behavior", () => {
  it("keeps an explicitly grouped checkbox as a group with empty options", () => {
    const { container } = render(
      <Checkbox groupLabel="Permissions" options={[]} value={[]} onChange={() => {}} />,
    );

    expect(container.querySelector("fieldset")).not.toBeNull();
    expect(screen.getByText("select.noOptions")).toBeTruthy();
    expect(container.querySelector('input[type="checkbox"]')).toBeNull();
  });

  it("remains grouped while loading and disables the loaded options", async () => {
    let resolve!: (rows: { id: number; name: string }[]) => void;
    const pending = new Promise<{ id: number; name: string }[]>(done => { resolve = done; });
    const onChange = vi.fn();
    render(<Checkbox disabled groupLabel="Permissions" options={[]} value={[]} onChange={onChange}
      fetchOptions={() => pending} xrefUrl="/disabled-permissions" xrefIdProp="id" xrefDisplayProp="name" />);
    expect(screen.getByText("select.loadingOptions").closest("fieldset")).toBeTruthy();
    resolve([{ id: 1, name: "Read" }]);
    const option = await screen.findByRole("checkbox", { name: "Read" });
    expect(option.hasAttribute("disabled")).toBe(true);
    option.click();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("stays a group when xref loading fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchOptions = vi.fn(async () => {
      throw new Error("xref failed");
    });
    render(
      <Checkbox
        groupLabel="Permissions"
        options={[]}
        value={[]}
        fetchOptions={fetchOptions}
        xrefUrl="/failed-checkbox-xref"
        xrefIdProp="id"
        xrefDisplayProp="name"
      />,
    );

    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(1));
    expect(document.querySelector("fieldset")).not.toBeNull();
    errorSpy.mockRestore();
  });
  it("keeps a standalone checkbox in single boolean mode", () => {
    const { container } = render(<Checkbox label="Enabled" options={[]} checked={false} />);

    expect(container.querySelector("fieldset")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Enabled" })).toBeTruthy();
  });
});
