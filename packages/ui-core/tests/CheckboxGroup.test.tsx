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
