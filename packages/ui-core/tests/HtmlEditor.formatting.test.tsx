import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act, waitFor, within } from "@testing-library/react";
import { HtmlEditor } from "../src/components/HtmlEditor/HtmlEditor";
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

describe("HtmlEditor - Enter in an empty (formatted) list item exits the list", () => {
  afterEach(() => {
    cleanup();
    window.getSelection()?.removeAllRanges();
  });

  const ZWSP = "\u200B";
  // Empty list items as left behind by toggling formatting at a collapsed caret
  const EMPTY_ITEMS: Array<[string, string]> = [
    ["no formatting", `<li>${ZWSP}</li>`],
    ["bold", `<li><strong>${ZWSP}</strong></li>`],
    ["italic", `<li><em>${ZWSP}</em></li>`],
    ["underline", `<li><u>${ZWSP}</u></li>`],
    ["strikethrough", `<li><del>${ZWSP}</del></li>`],
    ["bold + italic + underline", `<li><strong><em><u>${ZWSP}</u></em></strong></li>`],
  ];

  function renderList(listTag: "ul" | "ol", emptyItem: string) {
    const onChange = vi.fn();
    render(<HtmlEditor label="Editor" onChange={onChange} value={`<${listTag}><li><strong>kept</strong> item</li>${emptyItem}</${listTag}>`} />);
    const editor = screen.getByRole("textbox", { name: "Editor" });
    const emptyLi = editor.querySelectorAll("li")[1];
    return { editor, emptyLi, onChange };
  }

  function caretIn(node: Node, offset = 0) {
    const range = document.createRange();
    range.setStart(node, offset);
    range.collapse(true);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });
  }

  function deepestText(el: Element): Node {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    return walker.nextNode() ?? el;
  }

  for (const listTag of ["ul", "ol"] as const) {
    it.each(EMPTY_ITEMS)(`<${listTag}> with %s: Enter leaves the list and moves the caret after it`, (_name, emptyItem) => {
      const { editor, emptyLi, onChange } = renderList(listTag, emptyItem);
      caretIn(deepestText(emptyLi), 1);

      const notPrevented = fireEvent.keyDown(editor, { key: "Enter" });
      expect(notPrevented).toBe(false);

      const list = editor.querySelector(listTag)!;
      // The empty item is gone; the existing formatted item is unchanged
      expect(list.querySelectorAll("li")).toHaveLength(1);
      expect(list.querySelector("li")!.innerHTML).toBe("<strong>kept</strong> item");
      // A paragraph follows the list and holds the caret
      const para = list.nextElementSibling as HTMLElement;
      expect(para.tagName).toBe("P");
      const sel = window.getSelection()!;
      expect(sel.isCollapsed).toBe(true);
      expect(para.contains(sel.anchorNode)).toBe(true);
      // Value and toolbar state follow the new caret position
      expect(onChange.mock.calls[onChange.mock.calls.length - 1][0]).toContain("<p>");
      for (const name of ["Bold", "Italic", "Underline", "Strikethrough"]) {
        expect(screen.getByRole("button", { name: new RegExp(`^${name}( \\(.*\\))?$`) })).toHaveAttribute("aria-pressed", "false");
      }
    });
  }

  it("finds the list item when the caret container is the <li> element itself", () => {
    const { editor, emptyLi } = renderList("ul", `<li><strong>${ZWSP}</strong></li>`);
    caretIn(emptyLi, 0);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(false);
    expect(editor.querySelectorAll("li")).toHaveLength(1);
    expect(editor.querySelector("ul + p")).not.toBeNull();
  });

  it("removes a list that becomes empty", () => {
    render(<HtmlEditor label="Editor" value={`<ol><li><em>${ZWSP}</em></li></ol>`} />);
    const editor = screen.getByRole("textbox", { name: "Editor" });
    caretIn(deepestText(editor.querySelector("li")!), 1);
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(editor.querySelector("ol")).toBeNull();
    expect(editor.querySelector("p")).not.toBeNull();
  });

  it("updates the toolbar from Bold pressed to not pressed when leaving the list", () => {
    const { editor, emptyLi } = renderList("ul", `<li><strong>${ZWSP}</strong></li>`);
    caretIn(deepestText(emptyLi), 1);
    const bold = screen.getByRole("button", { name: /^Bold/ });
    expect(bold).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(editor, { key: "Enter" });
    expect(bold).toHaveAttribute("aria-pressed", "false");
  });

  it("does not remove a list item that only contains an image", () => {
    render(<HtmlEditor label="Editor" value={`<ul><li>one</li><li><img src="https://example.com/a.png" alt="a"></li></ul>`} />);
    const editor = screen.getByRole("textbox", { name: "Editor" });
    caretIn(editor.querySelectorAll("li")[1], 0);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(true);
    expect(editor.querySelectorAll("li")).toHaveLength(2);
    expect(editor.querySelector("img")).not.toBeNull();
  });

  it("leaves non-empty list items to the browser", () => {
    const { editor } = renderList("ul", "<li>text</li>");
    caretIn(deepestText(editor.querySelectorAll("li")[1]), 4);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(true);
    expect(editor.querySelectorAll("li")).toHaveLength(2);
  });

  it.each([
    ["Shift+Enter", { shiftKey: true }],
    ["Ctrl+Enter", { ctrlKey: true }],
    ["Alt+Enter", { altKey: true }],
    ["Meta+Enter", { metaKey: true }],
    ["IME composition", { isComposing: true }],
    ["IME keyCode 229", { keyCode: 229 }],
  ])("%s in an empty item keeps the browser behaviour", (_name, init) => {
    const { editor, emptyLi } = renderList("ul", `<li><strong>${ZWSP}</strong></li>`);
    caretIn(deepestText(emptyLi), 1);
    expect(fireEvent.keyDown(editor, { key: "Enter", ...init })).toBe(true);
    expect(editor.querySelectorAll("li")).toHaveLength(2);
  });

  it("does nothing for a non-collapsed selection", () => {
    const { editor, emptyLi } = renderList("ul", `<li><strong>${ZWSP}</strong></li>`);
    const range = document.createRange();
    range.setStart(deepestText(editor.querySelector("li")!), 0);
    range.setEnd(deepestText(emptyLi), 1);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(true);
    expect(editor.querySelectorAll("li")).toHaveLength(2);
  });

  it("does nothing when read-only", () => {
    render(<HtmlEditor label="Editor" readOnly value={`<ul><li>one</li><li><strong>${ZWSP}</strong></li></ul>`} />);
    const editor = screen.getByRole("textbox", { name: "Editor" });
    caretIn(deepestText(editor.querySelectorAll("li")[1]), 1);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(true);
    expect(editor.querySelectorAll("li")).toHaveLength(2);
  });

  it("ignores a list item outside the editor", () => {
    render(
      <ul>
        <li>
          <HtmlEditor label="Editor" value={`<p>${ZWSP}</p>`} />
        </li>
      </ul>
    );
    const editor = screen.getByRole("textbox", { name: "Editor" });
    caretIn(deepestText(editor.querySelector("p")!), 1);
    expect(fireEvent.keyDown(editor, { key: "Enter" })).toBe(true);
    expect(document.querySelectorAll("li")).toHaveLength(1);
  });
});

describe("HtmlEditor - deleting all content resets formatting", () => {
  afterEach(() => {
    cleanup();
    window.getSelection()?.removeAllRanges();
  });

  const ZWSP = "\u200B";
  const TOGGLES = ["Bold", "Italic", "Underline", "Strikethrough"];
  const toggle = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}( \\(.*\\))?$`) });
  const blockFormatLabel = () => screen.getByRole("button", { name: "Block format" }).textContent;

  function setup(value: string, props: Record<string, unknown> = {}) {
    const onChange = vi.fn();
    render(<HtmlEditor label="Editor" value={value} onChange={onChange} {...props} />);
    const editor = screen.getByRole("textbox", { name: "Editor" });
    act(() => editor.focus());
    return { editor, onChange };
  }

  function select(range: Range) {
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    act(() => {
      document.dispatchEvent(new Event("selectionchange"));
    });
  }

  function selectAll(editor: HTMLElement) {
    const range = document.createRange();
    range.selectNodeContents(editor);
    select(range);
  }

  /** Simulate the browser's native deletion: keydown, the DOM it leaves behind, then input. */
  function deleteWith(editor: HTMLElement, key: string, leftover: string, init: Record<string, unknown> = {}) {
    const notPrevented = fireEvent.keyDown(editor, { key, ...init });
    editor.innerHTML = leftover;
    fireEvent.input(editor);
    return notPrevented;
  }

  // [name, content, DOM left by the browser after native deletion]
  const CASES: Array<[string, string, string]> = [
    ["Bold", "<p><strong>bold text</strong></p>", `<p><strong>${ZWSP}</strong></p>`],
    ["Italic", "<p><em>italic</em></p>", "<p><em><br></em></p>"],
    ["Underline", "<p><u>under</u></p>", "<p><u><br></u></p>"],
    ["Strikethrough", "<p><del>struck</del></p>", "<p><del><br></del></p>"],
    ["Bullet list", "<ul><li>one</li><li>two</li></ul>", "<ul><li><br></li></ul>"],
    ["Numbered list", "<ol><li>one</li><li>two</li></ol>", "<ol><li><br></li></ol>"],
    ["Heading", "<h1>Title</h1>", "<h1><br></h1>"],
    ["Mixed inline and list", "<ul><li><strong><em>one</em></strong></li><li><u>two</u></li></ul><h2>x</h2>", "<ul><li><strong><em><br></em></strong></li></ul>"],
  ];

  for (const key of ["Backspace", "Delete"]) {
    it.each(CASES)(`%s: select all + ${key} resets the editor`, (_name, content, leftover) => {
      const { editor, onChange } = setup(content);
      selectAll(editor);
      onChange.mockClear();

      // Native deletion is not prevented
      expect(deleteWith(editor, key, leftover)).toBe(true);

      expect(editor.innerHTML).toBe("");
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith("");
      for (const name of TOGGLES) expect(toggle(name)).toHaveAttribute("aria-pressed", "false");
      expect(blockFormatLabel()).toContain("Paragraph");
      // Focus stays in the editor with a collapsed caret inside it
      expect(editor).toHaveFocus();
      const sel = window.getSelection()!;
      expect(sel.isCollapsed).toBe(true);
      expect(sel.anchorNode).toBe(editor);
    });
  }

  it("clears pressed toolbar state and a heading block format", async () => {
    const { editor } = setup("<h1><strong>Title</strong></h1>");
    const text = editor.querySelector("strong")!.firstChild!;
    const caret = document.createRange();
    caret.setStart(text, 2);
    caret.collapse(true);
    select(caret);
    fireEvent.keyUp(editor);
    await waitFor(() => expect(blockFormatLabel()).toContain("Heading 1"));
    expect(toggle("Bold")).toHaveAttribute("aria-pressed", "true");

    selectAll(editor);
    deleteWith(editor, "Backspace", "<h1><strong><br></strong></h1>");
    expect(toggle("Bold")).toHaveAttribute("aria-pressed", "false");
    expect(blockFormatLabel()).toContain("Paragraph");
  });

  it("text typed afterwards is unformatted", () => {
    const { editor, onChange } = setup("<ul><li><strong>one</strong></li></ul>");
    selectAll(editor);
    deleteWith(editor, "Backspace", "<ul><li><strong><br></strong></li></ul>");
    // The browser inserts typed text at the caret, which is directly inside the editor
    const sel = window.getSelection()!;
    sel.getRangeAt(0).insertNode(document.createTextNode("plain"));
    fireEvent.input(editor);
    expect(onChange).toHaveBeenLastCalledWith("plain");
    expect(editor.querySelector("strong, b, em, i, u, del, s, ul, ol, li, h1")).toBeNull();
  });

  it("enabling Bold after clearing starts fresh formatting", () => {
    const { editor } = setup("<p><em>old</em></p>");
    selectAll(editor);
    deleteWith(editor, "Delete", "<p><em><br></em></p>");
    const bold = toggle("Bold");
    fireEvent.mouseDown(bold);
    fireEvent.click(bold);
    expect(editor.querySelector("strong")).not.toBeNull();
    expect(editor.querySelector("em")).toBeNull();
    expect(bold).toHaveAttribute("aria-pressed", "true");
  });

  it("enabling formatting in an initially empty editor still works", () => {
    const { editor } = setup("");
    const caret = document.createRange();
    caret.setStart(editor, 0);
    caret.collapse(true);
    select(caret);
    const bold = toggle("Bold");
    fireEvent.mouseDown(bold);
    fireEvent.click(bold);
    expect(editor.querySelector("strong")?.textContent).toBe(ZWSP);
    expect(bold).toHaveAttribute("aria-pressed", "true");
  });

  it("partial deletion keeps formatting", () => {
    const { editor, onChange } = setup("<p><strong>bold text</strong></p>");
    const text = editor.querySelector("strong")!.firstChild!;
    const part = document.createRange();
    part.setStart(text, 0);
    part.setEnd(text, 4);
    select(part);
    onChange.mockClear();
    deleteWith(editor, "Backspace", "<p><strong> text</strong></p>");
    expect(editor.innerHTML).toBe("<p><strong> text</strong></p>");
    expect(onChange).toHaveBeenLastCalledWith("<p><strong> text</strong></p>");
  });

  it("deleting the text of one list item keeps the list", () => {
    const { editor } = setup("<ul><li>one</li><li>two</li></ul>");
    const two = editor.querySelectorAll("li")[1].firstChild!;
    const range = document.createRange();
    range.setStart(two, 0);
    range.setEnd(two, 3);
    select(range);
    deleteWith(editor, "Backspace", "<ul><li>one</li><li><br></li></ul>");
    expect(editor.querySelectorAll("li")).toHaveLength(2);
  });

  it("selecting only the text next to an image does not count as deleting everything", () => {
    const { editor } = setup('<p>text</p><p><img src="https://example.com/a.png" alt="a"></p>');
    const text = editor.querySelector("p")!.firstChild!;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 4);
    select(range);
    deleteWith(editor, "Backspace", '<p><br></p><p><img src="https://example.com/a.png" alt="a"></p>');
    expect(editor.querySelector("img")).not.toBeNull();
    expect(editor.querySelector("p")).not.toBeNull();
  });

  it("an image left behind after a full selection is kept", () => {
    const { editor } = setup('<p>text</p><p><img src="https://example.com/a.png" alt="a"></p>');
    selectAll(editor);
    deleteWith(editor, "Backspace", '<p><img src="https://example.com/a.png" alt="a"></p>');
    expect(editor.querySelector("img")).not.toBeNull();
  });

  it("a collapsed Backspace at the start does not reset", () => {
    const { editor } = setup("<p><strong>bold</strong></p>");
    const caret = document.createRange();
    caret.setStart(editor.querySelector("strong")!.firstChild!, 0);
    caret.collapse(true);
    select(caret);
    deleteWith(editor, "Backspace", "<p><strong><br></strong></p>");
    expect(editor.innerHTML).toBe("<p><strong><br></strong></p>");
  });

  it("IME composition is left alone", () => {
    const { editor } = setup("<p><strong>bold</strong></p>");
    selectAll(editor);
    deleteWith(editor, "Backspace", "<p><strong><br></strong></p>", { isComposing: true });
    expect(editor.innerHTML).toBe("<p><strong><br></strong></p>");
  });

  it("read-only editors are left alone", () => {
    const { editor } = setup("<p><strong>bold</strong></p>", { readOnly: true });
    selectAll(editor);
    deleteWith(editor, "Backspace", "<p><strong><br></strong></p>");
    expect(editor.innerHTML).toBe("<p><strong><br></strong></p>");
  });

  it("only the input that follows the deletion is cleaned up", () => {
    const { editor, onChange } = setup("<p><strong>bold</strong></p>");
    selectAll(editor);
    fireEvent.keyDown(editor, { key: "Backspace" });
    fireEvent.keyDown(editor, { key: "b" }); // another key resets the pending flag
    editor.innerHTML = "<p><strong><br></strong></p>";
    onChange.mockClear();
    fireEvent.input(editor);
    expect(editor.innerHTML).toBe("<p><strong><br></strong></p>");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
