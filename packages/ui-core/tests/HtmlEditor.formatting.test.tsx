import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act, waitFor, within } from "@testing-library/react";
import { HtmlEditor } from "../src/components/HtmlEditor";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

/**
 * Toolbar toggle buttons (Bold, Italic, Underline, Strikethrough) expose their
 * state with aria-pressed. The state is derived from the DOM at the caret or
 * selection, and is refreshed on selectionchange, key/mouse events and after
 * formatting commands.
 */

const TOGGLES = ["Bold", "Italic", "Underline", "Strikethrough"] as const;

function renderEditor(value: string, label = "Editor") {
  const utils = render(<HtmlEditor label={label} value={value} />);
  const editor = screen.getByRole("textbox", { name: label });
  return { ...utils, editor };
}

function toolbarButton(name: string, scope: HTMLElement = document.body) {
  // Some titles include a shortcut hint, e.g. "Bold (Ctrl+B)"
  return within(scope).getByRole("button", { name: new RegExp(`^${name}( \\(.*\\))?$`, "i") });
}

function setSelection(startNode: Node, startOffset: number, endNode = startNode, endOffset = startOffset) {
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(range);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
}

function textNode(root: HTMLElement, text: string): Text {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.textContent === text) return n as Text;
  }
  throw new Error(`text node "${text}" not found`);
}

function pressedState(scope?: HTMLElement) {
  return Object.fromEntries(
    TOGGLES.map((name) => [name, toolbarButton(name, scope).getAttribute("aria-pressed")])
  );
}

describe("HtmlEditor - formatting button state", () => {
  afterEach(() => {
    cleanup();
    window.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  describe("aria-pressed usage", () => {
    it("toggle buttons start unpressed", () => {
      renderEditor("<p>plain</p>");
      expect(pressedState()).toEqual({
        Bold: "false",
        Italic: "false",
        Underline: "false",
        Strikethrough: "false",
      });
    });

    it("ordinary action buttons do not get aria-pressed", () => {
      renderEditor("<p>plain</p>");
      for (const name of [
        "Undo",
        "Redo",
        "Insert Link",
        "Insert Image",
        "Clear Formatting",
        "Bullet List",
        "Numbered List",
        "Blockquote",
        "Inline Code",
        "Insert Code Block",
        "HTML View",
      ]) {
        expect(toolbarButton(name)).not.toHaveAttribute("aria-pressed");
      }
    });
  });

  describe("reflects the caret position", () => {
    it("caret inside <strong> presses Bold only", () => {
      const { editor } = renderEditor("<p>plain <strong>bold</strong></p>");
      setSelection(textNode(editor, "bold"), 2);
      expect(pressedState()).toEqual({
        Bold: "true",
        Italic: "false",
        Underline: "false",
        Strikethrough: "false",
      });
    });

    it("recognises each format, including nested and alternative tags", () => {
      const { editor } = renderEditor("<p>start</p>");
      // <b>/<i>/<s> are not in the default sanitizer allow-list for `value`, but
      // browsers' execCommand can still create them in the live DOM.
      editor.innerHTML = "<p><em><u>iu</u></em> <b>b</b> <i>i</i> <s>s</s> <del>d</del></p>";
      setSelection(textNode(editor, "iu"), 1);
      expect(pressedState()).toEqual({
        Bold: "false",
        Italic: "true",
        Underline: "true",
        Strikethrough: "false",
      });
      setSelection(textNode(editor, "b"), 1);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true");
      setSelection(textNode(editor, "i"), 1);
      expect(toolbarButton("Italic")).toHaveAttribute("aria-pressed", "true");
      setSelection(textNode(editor, "s"), 1);
      expect(toolbarButton("Strikethrough")).toHaveAttribute("aria-pressed", "true");
      setSelection(textNode(editor, "d"), 1);
      expect(toolbarButton("Strikethrough")).toHaveAttribute("aria-pressed", "true");
    });

    it("updates when the caret moves from formatted to plain text", () => {
      const { editor } = renderEditor("<p>plain <strong>bold</strong></p>");
      setSelection(textNode(editor, "bold"), 1);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true");

      setSelection(textNode(editor, "plain "), 2);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "false");
    });

    it("updates on keyup and mouseup even without a selectionchange event", async () => {
      const { editor } = renderEditor("<p>plain <strong>bold</strong></p>");
      const range = document.createRange();
      range.setStart(textNode(editor, "bold"), 1);
      range.collapse(true);
      window.getSelection()!.removeAllRanges();
      window.getSelection()!.addRange(range);

      fireEvent.keyUp(editor, { key: "ArrowRight" });
      await waitFor(() => expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true"));

      const plain = document.createRange();
      plain.setStart(textNode(editor, "plain "), 1);
      plain.collapse(true);
      window.getSelection()!.removeAllRanges();
      window.getSelection()!.addRange(plain);

      fireEvent.mouseUp(editor);
      await waitFor(() => expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "false"));
    });
  });

  describe("reflects selected text", () => {
    it("is pressed when the whole selection is formatted", () => {
      const { editor } = renderEditor("<p>plain <strong>bold text</strong></p>");
      const bold = textNode(editor, "bold text");
      setSelection(bold, 0, bold, 4);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true");
    });

    it("is not pressed when the selection mixes formatted and plain text", () => {
      const { editor } = renderEditor("<p>plain <strong>bold</strong></p>");
      setSelection(textNode(editor, "plain "), 0, textNode(editor, "bold"), 4);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "false");
    });

    it("ignores selections outside the editor", () => {
      render(
        <div>
          <HtmlEditor label="Editor" value="<p><strong>bold</strong></p>" />
          <p>outside text</p>
        </div>
      );
      const editor = screen.getByRole("textbox", { name: "Editor" });
      setSelection(textNode(editor, "bold"), 1);
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true");

      setSelection(textNode(document.body, "outside text"), 2);
      // Selecting text elsewhere on the page leaves the editor's state unchanged
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("after formatting actions", () => {
    it("Bold at a collapsed caret toggles aria-pressed on and off", () => {
      const { editor } = renderEditor("<p>plain</p>");
      const bold = toolbarButton("Bold");
      setSelection(textNode(editor, "plain"), 5);

      fireEvent.mouseDown(bold);
      fireEvent.click(bold);
      expect(editor.querySelector("strong")).not.toBeNull();
      expect(bold).toHaveAttribute("aria-pressed", "true");
      expect(bold).toHaveClass("wx-htmleditor-toolbar-btn-active");

      fireEvent.mouseDown(bold);
      fireEvent.click(bold);
      expect(editor.querySelector("strong")).toBeNull();
      expect(bold).toHaveAttribute("aria-pressed", "false");
      expect(bold).not.toHaveClass("wx-htmleditor-toolbar-btn-active");
    });

    it.each([
      ["Italic", "em"],
      ["Underline", "u"],
      ["Strikethrough", "del"],
    ])("%s at a collapsed caret presses the button", (name, tag) => {
      const { editor } = renderEditor("<p>plain</p>");
      const button = toolbarButton(name);
      setSelection(textNode(editor, "plain"), 5);
      fireEvent.mouseDown(button);
      fireEvent.click(button);
      expect(editor.querySelector(tag)).not.toBeNull();
      expect(button).toHaveAttribute("aria-pressed", "true");
      expect(toolbarButton("Bold")).toHaveAttribute("aria-pressed", "false");
    });

    it("keeps the active class in sync with aria-pressed", () => {
      const { editor } = renderEditor("<p>plain <em>it</em></p>");
      setSelection(textNode(editor, "it"), 1);
      for (const name of TOGGLES) {
        const button = toolbarButton(name);
        const pressed = button.getAttribute("aria-pressed") === "true";
        expect(button.classList.contains("wx-htmleditor-toolbar-btn-active")).toBe(pressed);
      }
    });
  });

  describe("multiple instances and cleanup", () => {
    it("each editor tracks its own state", () => {
      render(
        <div>
          <div data-testid="a">
            <HtmlEditor label="First" value="<p><strong>a-bold</strong></p>" />
          </div>
          <div data-testid="b">
            <HtmlEditor label="Second" value="<p><em>b-italic</em></p>" />
          </div>
        </div>
      );
      const first = screen.getByTestId("a");
      const second = screen.getByTestId("b");

      setSelection(textNode(first, "a-bold"), 1);
      expect(toolbarButton("Bold", first)).toHaveAttribute("aria-pressed", "true");
      expect(toolbarButton("Bold", second)).toHaveAttribute("aria-pressed", "false");

      setSelection(textNode(second, "b-italic"), 1);
      expect(toolbarButton("Italic", second)).toHaveAttribute("aria-pressed", "true");
      // The first editor keeps its last known state
      expect(toolbarButton("Bold", first)).toHaveAttribute("aria-pressed", "true");
      expect(toolbarButton("Italic", first)).toHaveAttribute("aria-pressed", "false");
    });

    it("removes its selectionchange listener on unmount", () => {
      const add = vi.spyOn(document, "addEventListener");
      const remove = vi.spyOn(document, "removeEventListener");
      const { unmount } = renderEditor("<p>plain</p>");
      const handlers = add.mock.calls.filter(([type]) => type === "selectionchange").map(([, h]) => h);
      expect(handlers.length).toBe(1);

      unmount();
      expect(remove).toHaveBeenCalledWith("selectionchange", handlers[0]);
    });
  });
});
