import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ColorPicker } from "../src/components/ColorPicker";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

// #3b82f6 -> hsv(217.2, 76.0%, 96.5%): the sliders show 217 / 76 / 96
const BLUE = "#3b82f6";

const slider = (name: string) => screen.getByRole("slider", { name });
const valueOf = (el: HTMLElement) => Number(el.getAttribute("aria-valuenow"));
const spectrumGroup = () => screen.getByRole("group", { name: "Saturation and brightness" });

function lastEmitted(fn: ReturnType<typeof vi.fn>): string {
  return fn.mock.calls[fn.mock.calls.length - 1][0] as string;
}

/** Selector position on the spectrum, in percent of width/height. */
function cursorPosition(container: HTMLElement) {
  const cursor = container.querySelector<HTMLElement>(".wx-color-picker__spectrum-cursor")!;
  return { left: parseFloat(cursor.style.left), top: parseFloat(cursor.style.top) };
}

/** Give the spectrum a 200x100 box at (0, 0) so pointer coordinates map to percentages. */
function mockSpectrumBox() {
  vi.spyOn(spectrumGroup(), "getBoundingClientRect").mockReturnValue({
    left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100, x: 0, y: 0, toJSON: () => ({}),
  } as DOMRect);
}

describe("ColorPicker - keyboard accessibility", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("two-dimensional spectrum (HSV saturation / brightness)", () => {
    it("is exposed as a group with two independent sliders", () => {
      render(<ColorPicker value={BLUE} inline />);
      const group = spectrumGroup();
      const saturation = slider("Saturation");
      const brightness = slider("Brightness");

      expect(group).toContainElement(saturation);
      expect(group).toContainElement(brightness);

      expect(saturation).toHaveAttribute("aria-orientation", "horizontal");
      expect(saturation).toHaveAttribute("aria-valuemin", "0");
      expect(saturation).toHaveAttribute("aria-valuemax", "100");
      expect(saturation).toHaveAttribute("aria-valuenow", "76");
      expect(saturation).toHaveAttribute("aria-valuetext", "76%");
      expect(saturation).toHaveAttribute("tabindex", "0");

      expect(brightness).toHaveAttribute("aria-orientation", "vertical");
      expect(brightness).toHaveAttribute("aria-valuemin", "0");
      expect(brightness).toHaveAttribute("aria-valuemax", "100");
      expect(brightness).toHaveAttribute("aria-valuenow", "96");
      expect(brightness).toHaveAttribute("aria-valuetext", "96%");
      expect(brightness).toHaveAttribute("tabindex", "0");
    });

    it("saturation keys change saturation only", async () => {
      render(<ColorPicker value={BLUE} inline />);
      const user = userEvent.setup();
      const saturation = slider("Saturation");
      saturation.focus();

      await user.keyboard("{ArrowLeft}");
      expect(valueOf(saturation)).toBe(75);
      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(valueOf(saturation)).toBe(77);
      await user.keyboard("{ArrowDown}");
      expect(valueOf(saturation)).toBe(76);
      await user.keyboard("{ArrowUp}");
      expect(valueOf(saturation)).toBe(77);
      await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
      expect(valueOf(saturation)).toBe(67);
      await user.keyboard("{PageUp}");
      expect(valueOf(saturation)).toBe(77);
      await user.keyboard("{PageDown}");
      expect(valueOf(saturation)).toBe(67);

      expect(valueOf(slider("Brightness"))).toBe(96);
      expect(valueOf(slider("Hue"))).toBe(217);
    });

    it("brightness keys change brightness only", async () => {
      render(<ColorPicker value={BLUE} inline />);
      const user = userEvent.setup();
      const brightness = slider("Brightness");
      brightness.focus();

      await user.keyboard("{ArrowUp}");
      expect(valueOf(brightness)).toBe(97);
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(valueOf(brightness)).toBe(95);
      await user.keyboard("{ArrowRight}");
      expect(valueOf(brightness)).toBe(96);
      await user.keyboard("{ArrowLeft}");
      expect(valueOf(brightness)).toBe(95);

      expect(valueOf(slider("Saturation"))).toBe(76);
      expect(valueOf(slider("Hue"))).toBe(217);
    });

    it("Home/End reach the saturation limits and update the colour", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      const saturation = slider("Saturation");
      saturation.focus();

      await user.keyboard("{Home}");
      expect(saturation).toHaveAttribute("aria-valuenow", "0");
      // No saturation at brightness 96.5% is a light grey (246, 246, 246)
      expect(lastEmitted(onChange)).toBe("#f6f6f6");

      await user.keyboard("{End}");
      expect(saturation).toHaveAttribute("aria-valuenow", "100");
      await user.keyboard("{ArrowRight}");
      expect(saturation).toHaveAttribute("aria-valuenow", "100");
    });

    it("Home/End reach the brightness limits and update the colour", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      const brightness = slider("Brightness");
      brightness.focus();

      await user.keyboard("{Home}");
      expect(brightness).toHaveAttribute("aria-valuenow", "0");
      expect(lastEmitted(onChange)).toBe("#000000");
      await user.keyboard("{ArrowDown}");
      expect(brightness).toHaveAttribute("aria-valuenow", "0");

      await user.keyboard("{End}");
      expect(brightness).toHaveAttribute("aria-valuenow", "100");
      await user.keyboard("{ArrowUp}");
      expect(brightness).toHaveAttribute("aria-valuenow", "100");
    });

    it("reaches white with saturation 0 and brightness 100", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      slider("Saturation").focus();
      await user.keyboard("{Home}");
      slider("Brightness").focus();
      await user.keyboard("{End}");
      expect(lastEmitted(onChange)).toBe("#ffffff");
    });

    it("keeps the hue and saturation through black and grey", async () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      const user = userEvent.setup();
      const brightness = slider("Brightness");
      brightness.focus();

      await user.keyboard("{Home}");
      expect(lastEmitted(onChange)).toBe("#000000");
      expect(valueOf(slider("Hue"))).toBe(217);
      expect(valueOf(slider("Saturation"))).toBe(76);

      slider("Saturation").focus();
      await user.keyboard("{Home}");
      brightness.focus();
      await user.keyboard("{End}");
      expect(lastEmitted(onChange)).toBe("#ffffff");
      expect(valueOf(slider("Hue"))).toBe(217);

      // Restoring saturation brings back the original hue, not red
      slider("Saturation").focus();
      await user.keyboard("{End}");
      expect(lastEmitted(onChange)).toBe("#0061ff");
    });

    it("keeps the hue when white or black is typed", async () => {
      render(<ColorPicker value={BLUE} formats={["hex"]} inline />);
      const user = userEvent.setup();
      const input = screen.getByRole("textbox", { name: "Color value" });

      await user.clear(input);
      await user.type(input, "#ffffff");
      expect(valueOf(slider("Hue"))).toBe(217);
      expect(valueOf(slider("Saturation"))).toBe(0);
      expect(valueOf(slider("Brightness"))).toBe(100);

      await user.clear(input);
      await user.type(input, "#000000");
      expect(valueOf(slider("Hue"))).toBe(217);
      expect(valueOf(slider("Brightness"))).toBe(0);
    });
  });

  describe("spectrum values for initial colours", () => {
    it.each([
      // value, hue, saturation, brightness, cursor left %, cursor top %
      ["#3b82f6", 217, 76, 96, 76.02, 3.53],
      ["#ffffff", 0, 0, 100, 3.5, 3.5], // white: top-left (clamped inside the spectrum)
      ["#000000", 0, 0, 0, 3.5, 96.5], // black: bottom edge
      ["#808080", 0, 0, 50, 3.5, 49.8], // grey: left edge, halfway down
      ["#ff0000", 0, 100, 100, 96.5, 3.5], // fully saturated: top-right
    ])("%s -> hue %i, saturation %i, brightness %i", (value, hue, sat, bright, left, top) => {
      const { container } = render(<ColorPicker value={value} inline />);
      expect(valueOf(slider("Hue"))).toBe(hue);
      expect(valueOf(slider("Saturation"))).toBe(sat);
      expect(valueOf(slider("Brightness"))).toBe(bright);
      const pos = cursorPosition(container);
      expect(pos.left).toBeCloseTo(left, 1);
      expect(pos.top).toBeCloseTo(top, 1);
    });

    it("emits the initial colour unchanged (no rounding drift)", () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      expect(lastEmitted(onChange)).toBe(BLUE);
    });

    it("moves the cursor when keyboard values change", async () => {
      const { container } = render(<ColorPicker value="#ff0000" inline />);
      const user = userEvent.setup();
      slider("Brightness").focus();
      await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}"); // 100 -> 50
      expect(cursorPosition(container).top).toBeCloseTo(50, 1);
      slider("Saturation").focus();
      await user.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}"); // 100 -> 60
      expect(cursorPosition(container).left).toBeCloseTo(60, 1);
    });
  });

  describe("pointer and keyboard consistency", () => {
    it("clicking the spectrum selects saturation (x) and brightness (y)", () => {
      const { container } = render(<ColorPicker value={BLUE} inline />);
      mockSpectrumBox();
      fireEvent.mouseDown(spectrumGroup(), { clientX: 100, clientY: 25 });
      fireEvent.mouseUp(window);
      expect(valueOf(slider("Saturation"))).toBe(50);
      expect(valueOf(slider("Brightness"))).toBe(75);
      expect(cursorPosition(container)).toEqual({ left: 50, top: 25 });
      // Focus moves to the saturation slider so the keyboard continues from here
      expect(slider("Saturation")).toHaveFocus();
    });

    it("pointer corners reach white, black and the pure hue", () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} onChange={onChange} inline />);
      mockSpectrumBox();
      fireEvent.mouseDown(spectrumGroup(), { clientX: 0, clientY: 0 });
      fireEvent.mouseUp(window);
      expect(lastEmitted(onChange)).toBe("#ffffff");
      fireEvent.mouseDown(spectrumGroup(), { clientX: 120, clientY: 100 });
      fireEvent.mouseUp(window);
      expect(lastEmitted(onChange)).toBe("#000000");
      fireEvent.mouseDown(spectrumGroup(), { clientX: 200, clientY: 0 });
      fireEvent.mouseUp(window);
      expect(lastEmitted(onChange)).toBe("#0061ff");
    });

    it("pointer and keyboard produce the same colour for the same position", async () => {
      const pointer = vi.fn();
      const keyboard = vi.fn();
      render(
        <div>
          <div data-testid="pointer"><ColorPicker value={BLUE} onChange={pointer} inline /></div>
          <div data-testid="keyboard"><ColorPicker value={BLUE} onChange={keyboard} inline /></div>
        </div>
      );
      const [pointerGroup] = screen.getAllByRole("group", { name: "Saturation and brightness" });
      vi.spyOn(pointerGroup, "getBoundingClientRect").mockReturnValue({
        left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100, x: 0, y: 0, toJSON: () => ({}),
      } as DOMRect);
      fireEvent.mouseDown(pointerGroup, { clientX: 60, clientY: 40 }); // saturation 30, brightness 60
      fireEvent.mouseUp(window);

      const user = userEvent.setup();
      const [, keyboardSat] = screen.getAllByRole("slider", { name: "Saturation" });
      const [, keyboardBright] = screen.getAllByRole("slider", { name: "Brightness" });
      keyboardSat.focus();
      await user.keyboard("{Home}{PageUp}{PageUp}{PageUp}"); // 30
      keyboardBright.focus();
      await user.keyboard("{Home}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}"); // 60

      expect(valueOf(keyboardSat)).toBe(30);
      expect(valueOf(keyboardBright)).toBe(60);
      expect(lastEmitted(keyboard)).toBe(lastEmitted(pointer));
    });

    it("dragging updates the colour and keeps the modal open", () => {
      render(<ColorPicker value={BLUE} />);
      fireEvent.click(screen.getByRole("button", { name: "Open color picker" }));
      mockSpectrumBox();
      fireEvent.mouseDown(spectrumGroup(), { clientX: 20, clientY: 20 });
      fireEvent.mouseMove(window, { clientX: 180, clientY: 10 });
      expect(valueOf(slider("Saturation"))).toBe(90);
      expect(valueOf(slider("Brightness"))).toBe(90);
      // Leaving the spectrum while dragging clamps to its edges
      fireEvent.mouseMove(window, { clientX: 500, clientY: -50 });
      expect(valueOf(slider("Saturation"))).toBe(100);
      expect(valueOf(slider("Brightness"))).toBe(100);
      fireEvent.mouseUp(window);
      fireEvent.mouseMove(window, { clientX: 0, clientY: 100 });
      expect(valueOf(slider("Saturation"))).toBe(100);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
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

  describe("focus indication", () => {
    it("renders a hidden focus guide for each spectrum dimension without extra tab stops", () => {
      const { container } = render(<ColorPicker value={BLUE} inline />);
      const satGuide = container.querySelector(".wx-color-picker__spectrum-guide--saturation")!;
      const brightGuide = container.querySelector(".wx-color-picker__spectrum-guide--brightness")!;
      for (const guide of [satGuide, brightGuide]) {
        expect(guide).toHaveAttribute("hidden");
        expect(guide).toHaveAttribute("aria-hidden", "true");
        expect(guide).not.toHaveAttribute("tabindex");
      }
      // Guides follow the cursor: horizontal guide at the cursor row, vertical at its column
      const pos = cursorPosition(container);
      expect(parseFloat((satGuide as HTMLElement).style.top)).toBeCloseTo(pos.top, 5);
      expect(parseFloat((brightGuide as HTMLElement).style.left)).toBeCloseTo(pos.left, 5);
    });
  });

  describe("unhandled keys", () => {
    it("does not prevent default for keys the sliders do not handle", () => {
      render(<ColorPicker value={BLUE} formats={["rgba"]} inline />);
      for (const name of ["Saturation", "Brightness", "Hue", "Opacity"]) {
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
      expect(slider("Brightness")).toHaveFocus();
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
      for (const name of ["Saturation", "Brightness", "Hue", "Opacity"]) {
        const el = slider(name);
        expect(el).toHaveAttribute("aria-disabled", "true");
        expect(el).not.toHaveAttribute("tabindex");
      }
      expect(spectrumGroup()).toHaveAttribute("aria-disabled", "true");
    });

    it("ignores keyboard and pointer input and does not emit changes", () => {
      const onChange = vi.fn();
      render(<ColorPicker value={BLUE} formats={["rgba"]} onChange={onChange} disabled inline />);
      onChange.mockClear();
      for (const name of ["Saturation", "Brightness", "Hue", "Opacity"]) {
        const el = slider(name);
        const before = el.getAttribute("aria-valuenow");
        expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(true);
        fireEvent.keyDown(el, { key: "Home" });
        fireEvent.keyDown(el, { key: "End" });
        expect(el.getAttribute("aria-valuenow")).toBe(before);
      }
      mockSpectrumBox();
      fireEvent.mouseDown(spectrumGroup(), { clientX: 0, clientY: 100 });
      fireEvent.mouseUp(window);
      expect(valueOf(slider("Brightness"))).toBe(96);
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
