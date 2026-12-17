import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ColorPicker } from "../src/components/ColorPicker";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

// #3b82f6 -> hsl(217, 91%, 60%)
const BLUE = "#3b82f6";

const slider = (name: string) => screen.getByRole("slider", { name });
const valueOf = (el: HTMLElement) => Number(el.getAttribute("aria-valuenow"));

function lastEmitted(fn: ReturnType<typeof vi.fn>): string {
  return fn.mock.calls[fn.mock.calls.length - 1][0] as string;
}

describe("ColorPicker - keyboard accessibility", () => {
  afterEach(() => cleanup());

  describe("two-dimensional spectrum", () => {
    it("is exposed as a group with two independent sliders", () => {
      render(<ColorPicker value={BLUE} inline />);
      const group = screen.getByRole("group", { name: "Saturation and lightness" });
      const saturation = slider("Saturation");
      const lightness = slider("Lightness");

      expect(group).toContainElement(saturation);
      expect(group).toContainElement(lightness);

      expect(saturation).toHaveAttribute("aria-orientation", "horizontal");
      expect(saturation).toHaveAttribute("aria-valuemin", "0");
      expect(saturation).toHaveAttribute("aria-valuemax", "100");
      expect(saturation).toHaveAttribute("aria-valuenow", "91");
      expect(saturation).toHaveAttribute("aria-valuetext", "91%");
      expect(saturation).toHaveAttribute("tabindex", "0");

      expect(lightness).toHaveAttribute("aria-orientation", "vertical");
      expect(lightness).toHaveAttribute("aria-valuemin", "0");
      expect(lightness).toHaveAttribute("aria-valuemax", "100");
      expect(lightness).toHaveAttribute("aria-valuenow", "60");
      expect(lightness).toHaveAttribute("aria-valuetext", "60%");
      expect(lightness).toHaveAttribute("tabindex", "0");
    });

    it("saturation arrows change saturation only", async () => {
      render(<ColorPicker value={BLUE} inline />);
      const user = userEvent.setup();
      const saturation = slider("Saturation");
      const lightness = slider("Lightness");
      saturation.focus();

      await user.keyboard("{ArrowLeft}");
      expect(valueOf(saturation)).toBe(90);
      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(valueOf(saturation)).toBe(92);
      await user.keyboard("{ArrowDown}");
      expect(valueOf(saturation)).toBe(91);
      await user.keyboard("{ArrowUp}");
      expect(valueOf(saturation)).toBe(92);
      await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      expect(valueOf(saturation)).toBe(82);
      await user.keyboard("{PageUp}");
      expect(valueOf(saturation)).toBe(92);
      await user.keyboard("{PageDown}");
      expect(valueOf(saturation)).toBe(82);

      expect(valueOf(lightness)).toBe(60);
      expect(valueOf(slider("Hue"))).toBe(217);
    });

    it("lightness arrows change lightness only", async () => {
      render(<ColorPicker value={BLUE} inline />);
      const user = userEvent.setup();
      const saturation = slider("Saturation");
      const lightness = slider("Lightness");
      lightness.focus();

      await user.keyboard("{ArrowUp}");
      expect(valueOf(lightness)).toBe(61);
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(valueOf(lightness)).toBe(59);
      await user.keyboard("{ArrowRight}");
      expect(valueOf(lightness)).toBe(60);
      await user.keyboard("{ArrowLeft}");
      expect(valueOf(lightness)).toBe(59);

      expect(valueOf(saturation)).toBe(91);
    });

    it("Home/End move saturation to its limits and update the colour", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      const saturation = slider("Saturation");
      saturation.focus();

      await user.keyboard("{Home}");
      expect(saturation).toHaveAttribute("aria-valuenow", "0");
      // saturation 0 at lightness 60% is a neutral grey
      expect(lastEmitted(onChange)).toBe("#999999");

      await user.keyboard("{End}");
      expect(saturation).toHaveAttribute("aria-valuenow", "100");

      // Stays within the limits announced by aria-valuemin/max
      await user.keyboard("{ArrowRight}");
      expect(saturation).toHaveAttribute("aria-valuenow", "100");
    });

    it("Home/End move lightness to its limits and update the colour", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      const lightness = slider("Lightness");
      lightness.focus();

      await user.keyboard("{End}");
      expect(lightness).toHaveAttribute("aria-valuenow", "100");
      expect(lastEmitted(onChange)).toBe("#ffffff");

      await user.keyboard("{Home}");
      expect(lightness).toHaveAttribute("aria-valuenow", "0");
      expect(lastEmitted(onChange)).toBe("#000000");

      await user.keyboard("{ArrowDown}");
      expect(lightness).toHaveAttribute("aria-valuenow", "0");
    });
  });

  describe("hue slider", () => {
    it("exposes role, label and range", () => {
      render(<ColorPicker value={BLUE} inline />);
      const hue = slider("Hue");
      expect(hue).toHaveAttribute("aria-valuemin", "0");
      expect(hue).toHaveAttribute("aria-valuemax", "360");
      expect(hue).toHaveAttribute("aria-valuenow", "217");
      expect(hue).toHaveAttribute("aria-valuetext", "217 degrees");
      expect(hue).toHaveAttribute("tabindex", "0");
    });

    it("arrows, Home and End update the hue within its range", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} formats={["hsl"]} inline />);
      const user = userEvent.setup();
      const hue = slider("Hue");
      hue.focus();

      await user.keyboard("{ArrowRight}");
      expect(valueOf(hue)).toBe(218);
      await user.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(valueOf(hue)).toBe(216);

      await user.keyboard("{Home}");
      expect(hue).toHaveAttribute("aria-valuenow", "0");
      expect(lastEmitted(onChange)).toMatch(/^hsl\(0, /);
      await user.keyboard("{ArrowLeft}");
      expect(hue).toHaveAttribute("aria-valuenow", "0");

      await user.keyboard("{End}");
      expect(hue).toHaveAttribute("aria-valuenow", "360");
      await user.keyboard("{ArrowRight}");
      expect(hue).toHaveAttribute("aria-valuenow", "360");
    });
  });

  describe("alpha slider", () => {
    it("exposes role, label and range", () => {
      render(<ColorPicker value="rgba(59, 130, 246, 0.4)" formats={["rgba"]} inline />);
      const alpha = slider("Opacity");
      expect(alpha).toHaveAttribute("aria-valuemin", "0");
      expect(alpha).toHaveAttribute("aria-valuemax", "100");
      expect(alpha).toHaveAttribute("aria-valuenow", "40");
      expect(alpha).toHaveAttribute("aria-valuetext", "40%");
    });

    it("arrows, Home and End update alpha and the emitted colour", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value="rgba(255, 0, 0, 0.5)" formats={["rgba"]} onChange={onChange} inline />);
      const user = userEvent.setup();
      const alpha = slider("Opacity");
      alpha.focus();

      await user.keyboard("{ArrowRight}");
      expect(alpha).toHaveAttribute("aria-valuenow", "51");
      expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 0.51)");

      await user.keyboard("{Home}");
      expect(alpha).toHaveAttribute("aria-valuenow", "0");
      expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 0.00)");
      await user.keyboard("{ArrowDown}");
      expect(alpha).toHaveAttribute("aria-valuenow", "0");

      await user.keyboard("{End}");
      expect(alpha).toHaveAttribute("aria-valuenow", "100");
      expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 1.00)");
    });
  });

  describe("unhandled keys", () => {
    it("does not prevent default for keys the sliders do not handle", () => {
      render(<ColorPicker value={BLUE} formats={["rgba"]} inline />);
      for (const name of ["Saturation", "Lightness", "Hue", "Opacity"]) {
        const el = slider(name);
        // fireEvent returns false when preventDefault() was called
        expect(fireEvent.keyDown(el, { key: "Tab" })).toBe(true);
        expect(fireEvent.keyDown(el, { key: "a" })).toBe(true);
        expect(fireEvent.keyDown(el, { key: "ArrowLeft", ctrlKey: true })).toBe(true);
        expect(fireEvent.keyDown(el, { key: "ArrowLeft" })).toBe(false);
      }
    });

    it("Tab moves focus through the controls in order", async () => {
      render(<ColorPicker value={BLUE} formats={["hex", "rgba"]} defaultFormat="rgba" inline />);
      const user = userEvent.setup();
      slider("Saturation").focus();
      await user.tab();
      expect(slider("Lightness")).toHaveFocus();
      await user.tab();
      expect(slider("Hue")).toHaveFocus();
      await user.tab();
      expect(slider("Opacity")).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("textbox")).toHaveFocus();
    });
  });

  describe("disabled state", () => {
    it("removes sliders from the tab order and marks them aria-disabled", () => {
      render(<ColorPicker value={BLUE} formats={["rgba"]} disabled inline />);
      for (const name of ["Saturation", "Lightness", "Hue", "Opacity"]) {
        const el = slider(name);
        expect(el).toHaveAttribute("aria-disabled", "true");
        expect(el).not.toHaveAttribute("tabindex");
      }
      expect(screen.getByRole("group", { name: "Saturation and lightness" })).toHaveAttribute(
        "aria-disabled",
        "true"
      );
    });

    it("ignores keyboard input and does not emit changes", () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} formats={["rgba"]} onChange={onChange} disabled inline />);
      onChange.mockClear();
      for (const name of ["Saturation", "Lightness", "Hue", "Opacity"]) {
        const el = slider(name);
        const before = el.getAttribute("aria-valuenow");
        expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(true);
        fireEvent.keyDown(el, { key: "Home" });
        fireEvent.keyDown(el, { key: "End" });
        expect(el.getAttribute("aria-valuenow")).toBe(before);
      }
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
