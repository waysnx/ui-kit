import { describe, it, expect, vi, afterEach } from "vitest";
import { useState } from "react";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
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

describe("ColorPicker - typed colours follow the selected format", () => {
  afterEach(() => cleanup());

  it("RGB selected: typed RGBA emits RGB with alpha 100%", async () => {
    const { onChange, user } = renderPicker("#ff0000", "rgb");
    onChange.mockClear();
    await user.clear(colorInput());
    await user.type(colorInput(), "rgba(0, 0, 255, 0.4)");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("rgb(0, 0, 255)");
    // Alpha stayed at 100%: switching to RGBA starts opaque
    await user.selectOptions(formatSelect(), "rgba");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
    expect(lastEmitted(onChange)).toBe("rgba(0, 0, 255, 1.00)");
  });

  it("HSL selected: typed HSLA emits HSL with alpha 100%", async () => {
    const { onChange, user } = renderPicker("#ff0000", "hsl");
    onChange.mockClear();
    await user.clear(colorInput());
    await user.type(colorInput(), "hsla(120, 100%, 50%, 0.3)");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("hsl(120, 100%, 50%)");
    await user.selectOptions(formatSelect(), "hsla");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
  });

  it("RGBA selected: typed alpha is preserved", async () => {
    const { onChange, user } = renderPicker("#ff0000", "rgba");
    onChange.mockClear();
    await user.clear(colorInput());
    await user.type(colorInput(), "rgba(0, 0, 255, 0.4)");

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("rgba(0, 0, 255, 0.40)");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "40");
  });

  it("does not reformat the input while typing, only on blur", async () => {
    const { onChange, user } = renderPicker("#ff0000", "rgb");
    onChange.mockClear();
    const input = colorInput();
    await user.clear(input);

    await user.type(input, "rgb(0,0");
    expect(input).toHaveValue("rgb(0,0"); // partial, invalid: left as typed
    expect(onChange).not.toHaveBeenCalled();

    await user.type(input, ",255)");
    // Valid now: the colour is emitted in the selected format, but the text is not rewritten
    expect(lastEmitted(onChange)).toBe("rgb(0, 0, 255)");
    expect(input).toHaveValue("rgb(0,0,255)");
    expect(input).toHaveFocus();

    await user.tab();
    expect(input).toHaveValue("rgb(0, 0, 255)");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("keeps focus in the input for every keystroke", async () => {
    const { user } = renderPicker("#ff0000", "hex");
    const input = colorInput();
    await user.clear(input);
    for (const ch of "#00ff00") {
      await user.type(input, ch);
      expect(input).toHaveFocus();
      expect(colorInput()).toBe(input); // same element: no remount
    }
    expect(input).toHaveValue("#00ff00");
  });

  it("emits each completed valid colour once", async () => {
    const { onChange } = renderPicker("#ff0000", "hex");
    onChange.mockClear();
    fireEvent.change(colorInput(), { target: { value: "#00ff00" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("#00ff00");

    // Re-entering the same colour is not a change
    fireEvent.change(colorInput(), { target: { value: "#00FF00" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("ColorPicker - swatches follow the selected format", () => {
  afterEach(() => cleanup());

  function renderWithPresets(defaultFormat: (typeof ALL_FORMATS)[number], presets: string[]) {
    const onChange = vi.fn();
    render(
      <ColorPicker
        value="#ff0000"
        formats={[...ALL_FORMATS]}
        defaultFormat={defaultFormat}
        presets={presets}
        onChange={onChange}
        inline
      />
    );
    onChange.mockClear();
    return { onChange, user: userEvent.setup() };
  }

  it("non-alpha format: a swatch with alpha emits that format at 100%", async () => {
    const { onChange, user } = renderWithPresets("rgb", ["rgba(0, 0, 255, 0.4)"]);
    await user.click(screen.getByTitle("rgba(0, 0, 255, 0.4)"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("rgb(0, 0, 255)");
    expect(colorInput()).toHaveValue("rgb(0, 0, 255)");
    await user.selectOptions(formatSelect(), "rgba");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
  });

  it("alpha format: a swatch with alpha keeps its alpha", async () => {
    const { onChange, user } = renderWithPresets("hsla", ["rgba(0, 0, 255, 0.4)"]);
    await user.click(screen.getByTitle("rgba(0, 0, 255, 0.4)"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(lastEmitted(onChange)).toBe("hsla(240, 100%, 50%, 0.40)");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "40");
  });
});

describe("ColorPicker - controlled usage", () => {
  afterEach(() => cleanup());

  it("does not loop or emit stale values when the parent feeds onChange back into value", async () => {
    const spy = vi.fn();
    function Controlled() {
      const [color, setColor] = useState("rgb(255, 0, 0)");
      return (
        <div>
          <ColorPicker
            value={color}
            formats={["rgb", "rgba"]}
            defaultFormat="rgb"
            onChange={(c) => {
              spy(c);
              setColor(c);
            }}
            inline
          />
          <output data-testid="parent-value">{color}</output>
        </div>
      );
    }
    render(<Controlled />);
    expect(spy).toHaveBeenCalledTimes(1); // initial mount emission
    expect(spy).toHaveBeenLastCalledWith("rgb(255, 0, 0)");

    const user = userEvent.setup();
    const input = colorInput();
    await user.clear(input);
    await user.type(input, "rgb(0, 128, 0)");

    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenLastCalledWith("rgb(0, 128, 0)");
    expect(screen.getByTestId("parent-value")).toHaveTextContent("rgb(0, 128, 0)");
    expect(input).toHaveFocus();

    await user.selectOptions(formatSelect(), "rgba");
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy).toHaveBeenLastCalledWith("rgba(0, 128, 0, 1.00)");
    expect(screen.getByTestId("parent-value")).toHaveTextContent("rgba(0, 128, 0, 1.00)");
  });
});

describe("ColorPicker - HSV / HSVA input", () => {
  afterEach(() => cleanup());

  async function typeInto(defaultFormat: (typeof ALL_FORMATS)[number], text: string) {
    const picker = renderPicker("#3b82f6", defaultFormat);
    picker.onChange.mockClear();
    await picker.user.clear(colorInput());
    await picker.user.type(colorInput(), text);
    return picker;
  }

  it.each([
    ["rgb", "hsv(0, 100%, 100%)", "rgb(255, 0, 0)"],
    ["hex", "hsv(240, 100%, 50%)", "#000080"],
    ["rgb", "hsv(0, 0%, 50%)", "rgb(128, 128, 128)"],
    ["hsl", "hsv(120, 100%, 100%)", "hsl(120, 100%, 50%)"],
  ] as const)("%s selected: typed %s emits %s", async (format, typed, expected) => {
    const { onChange } = await typeInto(format, typed);
    expect(lastEmitted(onChange)).toBe(expected);
  });

  it("HSVA keeps its alpha when an alpha format is selected", async () => {
    const { onChange } = await typeInto("rgba", "hsva(120, 100%, 100%, 0.4)");
    expect(lastEmitted(onChange)).toBe("rgba(0, 255, 0, 0.40)");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "40");
  });

  it("HSVA alpha resets to 100% when a non-alpha format is selected", async () => {
    const { onChange, user } = await typeInto("rgb", "hsva(120, 100%, 100%, 0.4)");
    expect(lastEmitted(onChange)).toBe("rgb(0, 255, 0)");
    await user.selectOptions(formatSelect(), "rgba");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "100");
  });

  it("an HSVA initial value is parsed with its alpha", () => {
    const onChange = vi.fn();
    render(<ColorPicker value="hsva(240, 100%, 100%, 0.25)" formats={["rgba"]} onChange={onChange} inline />);
    expect(lastEmitted(onChange)).toBe("rgba(0, 0, 255, 0.25)");
    expect(alphaSlider()).toHaveAttribute("aria-valuenow", "25");
  });
});
