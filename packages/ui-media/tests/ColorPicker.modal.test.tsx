import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ColorPicker } from "../src/components/ColorPicker";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

const PRESETS = ["#ff0000", "#00ff00", "#0000ff"];

const trigger = (name = "Open color picker") => screen.getByRole("button", { name });
const dialog = () => screen.queryByRole("dialog");

async function openPicker(props: Partial<React.ComponentProps<typeof ColorPicker>> = {}) {
  const user = userEvent.setup();
  const utils = render(
    <div>
      <button type="button">Before</button>
      <ColorPicker value="#3b82f6" formats={["hex", "rgba"]} presets={PRESETS} {...props} />
      <button type="button">After</button>
    </div>
  );
  await user.click(trigger());
  return { user, ...utils };
}

describe("ColorPicker - modal accessibility", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("trigger", () => {
    it("is a real button with an accessible name and popup state", () => {
      render(<ColorPicker value="#3b82f6" ariaLabel="Choose brand color" />);
      const button = trigger("Choose brand color");
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveAttribute("type", "button");
      expect(button).toHaveAttribute("aria-haspopup", "dialog");
      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("does not take focus on initial mount", () => {
      render(<ColorPicker value="#3b82f6" />);
      expect(trigger()).not.toHaveFocus();
      expect(document.body).toHaveFocus();
    });

    it.each(["{Enter}", " "])("opens with the keyboard (%s)", async (key) => {
      render(<ColorPicker value="#3b82f6" />);
      const user = userEvent.setup();
      trigger().focus();
      await user.keyboard(key);
      expect(dialog()).toBeInTheDocument();
      expect(trigger()).toHaveAttribute("aria-expanded", "true");
    });

    it("is disabled and cannot open the modal when disabled", async () => {
      render(<ColorPicker value="#3b82f6" disabled />);
      const user = userEvent.setup();
      expect(trigger()).toBeDisabled();
      await user.click(trigger());
      await user.click(screen.getByRole("textbox", { name: "Selected color" }));
      expect(dialog()).not.toBeInTheDocument();
    });
  });

  describe("dialog semantics and initial focus", () => {
    it("has role dialog, aria-modal and an accessible name", async () => {
      await openPicker();
      const d = screen.getByRole("dialog", { name: "Color picker" });
      expect(d).toHaveAttribute("aria-modal", "true");
      const titleId = d.getAttribute("aria-labelledby")!;
      expect(document.getElementById(titleId)).toHaveTextContent("Color picker");
    });

    it("moves focus to the first control when opened", async () => {
      await openPicker();
      expect(screen.getByRole("slider", { name: "Saturation" })).toHaveFocus();
    });

    it("uses unique dialog title ids for multiple instances", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <ColorPicker value="#ff0000" ariaLabel="First" />
          <ColorPicker value="#00ff00" ariaLabel="Second" />
        </div>
      );
      await user.click(trigger("First"));
      const firstId = dialog()!.getAttribute("aria-labelledby");
      await user.keyboard("{Escape}");
      await user.click(trigger("Second"));
      const secondId = dialog()!.getAttribute("aria-labelledby");
      expect(firstId).toBeTruthy();
      expect(firstId).not.toBe(secondId);
    });
  });

  describe("focus trap", () => {
    it("Tab from the last control wraps to the first", async () => {
      const { user } = await openPicker();
      screen.getByTitle(PRESETS[PRESETS.length - 1]).focus();
      await user.tab();
      expect(screen.getByRole("slider", { name: "Saturation" })).toHaveFocus();
    });

    it("Shift+Tab from the first control wraps to the last", async () => {
      const { user } = await openPicker();
      expect(screen.getByRole("slider", { name: "Saturation" })).toHaveFocus();
      await user.tab({ shift: true });
      expect(document.activeElement).toHaveAttribute("title", PRESETS[PRESETS.length - 1]);
    });

    it("keeps focus inside the dialog across a full Tab cycle", async () => {
      const { user } = await openPicker();
      const d = dialog()!;
      for (let i = 0; i < 12; i++) {
        await user.tab();
        expect(d).toContainElement(document.activeElement as HTMLElement);
      }
      for (let i = 0; i < 12; i++) {
        await user.tab({ shift: true });
        expect(d).toContainElement(document.activeElement as HTMLElement);
      }
    });

    it("skips controls hidden by the current format", async () => {
      // HEX has no alpha: the opacity slider is not rendered and is not part of the cycle.
      const { user } = await openPicker({ defaultFormat: "hex" });
      expect(screen.queryByRole("slider", { name: "Opacity" })).not.toBeInTheDocument();
      await user.tab(); // Brightness
      await user.tab(); // Hue
      await user.tab();
      expect(screen.getByRole("textbox", { name: "Color value" })).toHaveFocus();
    });
  });

  describe("closing and focus restoration", () => {
    it("Escape closes the dialog and returns focus to the trigger", async () => {
      const { user } = await openPicker();
      await user.keyboard("{Escape}");
      expect(dialog()).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
      expect(trigger()).toHaveAttribute("aria-expanded", "false");
    });

    it("backdrop click closes the dialog and returns focus to the trigger", async () => {
      const { user, container } = await openPicker();
      await user.click(container.querySelector(".wx-color-picker__backdrop")!);
      expect(dialog()).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
    });

    it("choosing a preset closes the dialog and returns focus to the trigger", async () => {
      const { user } = await openPicker();
      await user.click(screen.getByTitle(PRESETS[0]));
      expect(dialog()).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
    });

    it("clicking outside closes without stealing focus from the clicked element", async () => {
      const { user } = await openPicker();
      const after = screen.getByRole("button", { name: "After" });
      // The backdrop covers the page in a browser; simulate an outside mousedown directly.
      fireEvent.mouseDown(after);
      after.focus();
      expect(dialog()).not.toBeInTheDocument();
      expect(after).toHaveFocus();
      expect(trigger()).not.toHaveFocus();
      await user.keyboard("{Escape}");
      expect(after).toHaveFocus();
    });

    it("can be reopened and closed repeatedly", async () => {
      const { user } = await openPicker();
      await user.keyboard("{Escape}");
      await user.keyboard("{Enter}");
      expect(dialog()).toBeInTheDocument();
      expect(screen.getByRole("slider", { name: "Saturation" })).toHaveFocus();
      await user.keyboard("{Escape}");
      expect(trigger()).toHaveFocus();
    });
  });

  describe("listener cleanup", () => {
    it("removes document listeners when the dialog closes", async () => {
      const add = vi.spyOn(document, "addEventListener");
      const remove = vi.spyOn(document, "removeEventListener");
      const { user } = await openPicker();
      const added = add.mock.calls.filter(([type]) => type === "keydown" || type === "mousedown");
      expect(added.length).toBeGreaterThanOrEqual(2);

      await user.keyboard("{Escape}");
      for (const [type, handler] of added) {
        expect(remove).toHaveBeenCalledWith(type, handler);
      }
    });

    it("removes document listeners when unmounted while open", async () => {
      const add = vi.spyOn(document, "addEventListener");
      const remove = vi.spyOn(document, "removeEventListener");
      const { unmount } = await openPicker();
      const added = add.mock.calls.filter(([type]) => type === "keydown" || type === "mousedown");
      unmount();
      for (const [type, handler] of added) {
        expect(remove).toHaveBeenCalledWith(type, handler);
      }
      // A stray Escape after unmount must not throw or refocus anything.
      expect(() => fireEvent.keyDown(document, { key: "Escape" })).not.toThrow();
    });
  });

  describe("inline mode", () => {
    it("renders no trigger or dialog and does not move focus on mount", () => {
      render(<ColorPicker value="#3b82f6" inline />);
      expect(screen.queryByRole("button", { name: "Open color picker" })).not.toBeInTheDocument();
      expect(dialog()).not.toBeInTheDocument();
      expect(document.body).toHaveFocus();
      expect(screen.getByRole("slider", { name: "Saturation" })).toBeInTheDocument();
    });

    it("does not trap Tab or react to Escape", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <ColorPicker value="#3b82f6" inline />
          <button type="button">After</button>
        </div>
      );
      // Last control of the inline picker (default formats show the format dropdown)
      screen.getByRole("combobox", { name: "Color format" }).focus();
      await user.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
      await user.keyboard("{Escape}");
      expect(screen.getByRole("slider", { name: "Saturation" })).toBeInTheDocument();
    });
  });
});
