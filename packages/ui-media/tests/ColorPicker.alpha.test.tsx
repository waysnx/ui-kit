import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ColorPicker } from "../src/components/ColorPicker";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

/**
 * Team-agreed alpha rules when the format changes:
 * - RGBA -> RGB:  reset alpha to 100%
 * - HSLA -> HSL:  reset alpha to 100%
 * - RGBA -> HSLA: preserve alpha
 * - RGB -> RGBA:  start alpha at 100%
 *
 * Each test checks the emitted onChange value, the alpha slider value, and the
 * value shown in the color input.
 */

const ALL_FORMATS = ["hex", "rgb", "rgba", "hsl", "hsla"] as const;

function lastEmitted(fn: ReturnType<typeof vi.fn>): string {
  return fn.mock.calls[fn.mock.calls.length - 1][0] as string;
}

function renderPicker(value: string, defaultFormat: (typeof ALL_FORMATS)[number]) {
  const onChange = vi.fn();
  render(
    <ColorPicker
      value={value}
      formats={[...ALL_FORMATS]}
      defaultFormat={defaultFormat}
      onChange={onChange}
      inline
    />
  );
  return { onChange, user: userEvent.setup() };
}

const formatSelect = () => screen.getByRole("combobox", { name: "Color format" });
const alphaSlider = () => screen.queryByRole("slider", { name: "Opacity" });
const colorInput = () => screen.getByRole("textbox");

describe("ColorPicker - alpha behaviour on format change", () => {
  afterEach(() => cleanup());

  it("shows the alpha value parsed from an RGBA value on mount", () => {
    const { onChange } = renderPicker("rgba(255, 0, 0, 0.5)", "rgba");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "50");
    expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 0.50)");
    expect(colorInput()).toHaveValue("rgba(255, 0, 0, 0.50)");
  });

  it("RGBA -> RGB resets alpha to 100%", async () => {
    const { onChange, user } = renderPicker("rgba(255, 0, 0, 0.5)", "rgba");

    await user.selectOptions(formatSelect(), "rgb");

    expect(lastEmitted(onChange)).toBe("rgb(255, 0, 0)");
    expect(colorInput()).toHaveValue("rgb(255, 0, 0)");
    // RGB has no alpha channel, so the slider is not rendered.
    expect(alphaSlider()).not.toBeInTheDocument();
    // The emitted RGB value is opaque; switching back to an alpha format proves the reset.
    await user.selectOptions(formatSelect(), "rgba");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 1.00)");
  });

  it("HSLA -> HSL resets alpha to 100%", async () => {
    const { onChange, user } = renderPicker("hsla(0, 100%, 50%, 0.3)", "hsla");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "30");
    expect(lastEmitted(onChange)).toBe("hsla(0, 100%, 50%, 0.30)");

    await user.selectOptions(formatSelect(), "hsl");

    expect(lastEmitted(onChange)).toBe("hsl(0, 100%, 50%)");
    expect(colorInput()).toHaveValue("hsl(0, 100%, 50%)");
    expect(alphaSlider()).not.toBeInTheDocument();

    await user.selectOptions(formatSelect(), "hsla");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("hsla(0, 100%, 50%, 1.00)");
  });

  it("RGBA -> HSLA preserves the existing alpha", async () => {
    const { onChange, user } = renderPicker("rgba(255, 0, 0, 0.5)", "rgba");

    await user.selectOptions(formatSelect(), "hsla");

    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "50");
    expect(lastEmitted(onChange)).toBe("hsla(0, 100%, 50%, 0.50)");
    expect(colorInput()).toHaveValue("hsla(0, 100%, 50%, 0.50)");
  });

  it("RGBA -> HSLA preserves an alpha changed with the keyboard", async () => {
    const { onChange, user } = renderPicker("rgba(255, 0, 0, 1)", "rgba");
    const slider = alphaSlider()!;
    slider.focus();
    await user.keyboard("{Home}");
    await user.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}"); // 0 -> 20
    expect(slider).toHaveAttribute("aria-valuenow", "20");

    await user.selectOptions(formatSelect(), "hsla");

    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "20");
    expect(lastEmitted(onChange)).toBe("hsla(0, 100%, 50%, 0.20)");
  });

  it("RGB -> RGBA starts alpha at 100%", async () => {
    const { onChange, user } = renderPicker("rgb(255, 0, 0)", "rgb");
    expect(alphaSlider()).not.toBeInTheDocument();

    await user.selectOptions(formatSelect(), "rgba");

    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 1.00)");
    expect(colorInput()).toHaveValue("rgba(255, 0, 0, 1.00)");
  });

  it("RGB -> RGBA starts at 100% even when the initial value carried an alpha", async () => {
    // Initial format is RGB, so the 0.4 alpha in the value must not leak into RGBA later.
    const { onChange, user } = renderPicker("rgba(255, 0, 0, 0.4)", "rgb");
    expect(lastEmitted(onChange)).toBe("rgb(255, 0, 0)");

    await user.selectOptions(formatSelect(), "rgba");

    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 1.00)");
  });

  it("HEX -> RGBA starts alpha at 100%", async () => {
    const { onChange, user } = renderPicker("#ff0000", "hex");

    await user.selectOptions(formatSelect(), "rgba");

    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("rgba(255, 0, 0, 1.00)");
  });

  it("the format dropdown lists every supported format and reflects the selection", async () => {
    const { user } = renderPicker("#ff0000", "hex");
    const options = screen.getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(options).toEqual([...ALL_FORMATS]);
    expect(formatSelect()).toHaveValue("hex");

    await user.selectOptions(formatSelect(), "hsl");
    expect(formatSelect()).toHaveValue("hsl");
    expect(colorInput()).toHaveValue("hsl(0, 100%, 50%)");
  });

  it("does not render the dropdown when only one format is supported", () => {
    render(<ColorPicker value="#ff0000" formats={["rgba"]} inline />);
    expect(screen.queryByRole("combobox", { name: "Color format" })).not.toBeInTheDocument();
    expect(alphaSlider()).toBeInTheDocument();
  });
});
