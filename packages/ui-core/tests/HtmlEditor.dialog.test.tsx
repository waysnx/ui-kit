import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HtmlEditor } from "../src/components/HtmlEditor";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

type EditorProps = React.ComponentProps<typeof HtmlEditor>;

function renderEditor(props: Partial<EditorProps> = {}) {
  const onChange = vi.fn();
  const utils = render(
    <HtmlEditor label="Editor" value="<p>hello world</p>" onChange={onChange} {...props} />
  );
  const editor = screen.getByRole("textbox", { name: "Editor" });
  return { ...utils, editor, onChange, user: userEvent.setup() };
}

function placeCaret(node: Node, offset: number) {
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(range);
}

function firstText(root: HTMLElement): Text {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  return walker.nextNode() as Text;
}

/** Click a toolbar button the way a mouse does (mousedown saves the selection, then click). */
function clickToolbar(name: RegExp) {
  const button = screen.getByRole("button", { name });
  fireEvent.mouseDown(button);
  fireEvent.click(button);
  return button;
}

const LINK = /^insert link$/i;
const IMAGE = /^insert image$/i;

const openDialogs = () => document.querySelectorAll('[role="dialog"]');
const backdrops = () => document.querySelectorAll(".wx-htmleditor-dialog-backdrop");

describe("HtmlEditor - Link dialog", () => {
  afterEach(() => {
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());
    window.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  function openLinkDialog(props: Partial<EditorProps> = {}) {
    const utils = renderEditor(props);
    placeCaret(firstText(utils.editor), 5);
    const trigger = clickToolbar(LINK);
    const dialog = screen.getByRole("dialog", { name: "Insert Link" });
    return { ...utils, trigger, dialog };
  }

  it("has dialog semantics, an accessible name and labelled inputs", () => {
    const { dialog } = openLinkDialog();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    const title = document.getElementById(dialog.getAttribute("aria-labelledby")!);
    expect(title).toHaveTextContent("Insert Link");

    expect(within(dialog).getByLabelText("URL")).toHaveAttribute("type", "text");
    expect(within(dialog).getByLabelText("Link Text")).toHaveAttribute("type", "text");
    expect(within(dialog).getByLabelText("Open in new tab")).toHaveAttribute("type", "checkbox");
  });

  it("appends exactly one dialog and one backdrop", () => {
    openLinkDialog();
    expect(openDialogs()).toHaveLength(1);
    expect(backdrops()).toHaveLength(1);
  });

  it("moves initial focus to the URL input", () => {
    const { dialog } = openLinkDialog();
    expect(within(dialog).getByLabelText("URL")).toHaveFocus();
  });

  it("traps Tab and Shift+Tab, skipping the hidden Remove button", async () => {
    const { dialog, user } = openLinkDialog();
    const url = within(dialog).getByLabelText("URL");
    const insert = within(dialog).getByRole("button", { name: "Insert" });

    await user.tab({ shift: true });
    expect(insert).toHaveFocus();

    await user.tab();
    expect(url).toHaveFocus();

    for (let i = 0; i < 8; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
      expect(document.activeElement).not.toHaveTextContent("Remove Link");
    }
  });

  it("Escape closes and returns focus to the Link toolbar button", async () => {
    const { trigger, user } = openLinkDialog();
    await user.keyboard("{Escape}");
    expect(openDialogs()).toHaveLength(0);
    expect(backdrops()).toHaveLength(0);
    expect(trigger).toHaveFocus();
  });

  it("Cancel closes and returns focus to the Link toolbar button", async () => {
    const { dialog, trigger, user } = openLinkDialog();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(openDialogs()).toHaveLength(0);
    expect(trigger).toHaveFocus();
  });

  it("backdrop click closes and returns focus to the Link toolbar button", () => {
    const { trigger } = openLinkDialog();
    fireEvent.click(backdrops()[0]);
    expect(openDialogs()).toHaveLength(0);
    expect(trigger).toHaveFocus();
  });

  it("inserts a link, returns focus to the trigger and emits the new HTML", async () => {
    const { dialog, trigger, editor, onChange, user } = openLinkDialog();
    await user.type(within(dialog).getByLabelText("URL"), "https://example.com");
    await user.type(within(dialog).getByLabelText("Link Text"), "Example");
    await user.click(within(dialog).getByLabelText("Open in new tab"));
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));

    const link = editor.querySelector("a")!;
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveTextContent("Example");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(onChange.mock.calls[onChange.mock.calls.length - 1]?.[0]).toContain('href="https://example.com"');
    expect(openDialogs()).toHaveLength(0);
    expect(trigger).toHaveFocus();
  });

  it("shows an accessible error for an empty URL and keeps the dialog open", async () => {
    const { dialog, user } = openLinkDialog();
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));

    const alert = within(dialog).getByRole("alert");
    expect(alert).toHaveTextContent("URL is required");
    const url = within(dialog).getByLabelText("URL");
    expect(url).toHaveAttribute("aria-invalid", "true");
    expect(url).toHaveAttribute("aria-describedby", alert.id);
    expect(url).toHaveFocus();
    expect(openDialogs()).toHaveLength(1);

    await user.type(url, "h");
    expect(url).not.toHaveAttribute("aria-invalid");
    expect(url).not.toHaveAttribute("aria-describedby");
  });

  it("rejects unsupported URL schemes", async () => {
    const { dialog, editor, user } = openLinkDialog();
    await user.type(within(dialog).getByLabelText("URL"), "javascript:alert(1)");
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    expect(editor.querySelector("a")).toBeNull();
  });

  it("edits and removes an existing link", async () => {
    const { editor, user } = renderEditor({ value: '<p><a href="https://old.example">old</a></p>' });
    placeCaret(firstText(editor), 1);
    const trigger = clickToolbar(LINK);
    const dialog = screen.getByRole("dialog", { name: "Edit Link" });
    const remove = within(dialog).getByRole("button", { name: "Remove Link" });
    expect(remove).toBeVisible();

    await user.click(remove);
    expect(editor.querySelector("a")).toBeNull();
    expect(editor).toHaveTextContent("old");
    expect(trigger).toHaveFocus();
  });

  it("updates an existing link", async () => {
    const { editor, user } = renderEditor({ value: '<p><a href="https://old.example">old</a></p>' });
    placeCaret(firstText(editor), 1);
    clickToolbar(LINK);
    const dialog = screen.getByRole("dialog", { name: "Edit Link" });
    const url = within(dialog).getByLabelText("URL");
    await user.clear(url);
    await user.type(url, "https://new.example");
    await user.click(within(dialog).getByRole("button", { name: "Update" }));
    expect(editor.querySelectorAll("a")).toHaveLength(1);
    expect(editor.querySelector("a")).toHaveAttribute("href", "https://new.example");
  });

  it("populates fields from the onLinkInsert callback", () => {
    const onLinkInsert = vi.fn((_ctx, done) =>
      done({ url: "https://callback.example", text: "From callback", openInNewTab: true })
    );
    const { dialog } = openLinkDialog({ onLinkInsert });
    expect(onLinkInsert).toHaveBeenCalledTimes(1);
    expect(within(dialog).getByLabelText("URL")).toHaveValue("https://callback.example");
    expect(within(dialog).getByLabelText("Link Text")).toHaveValue("From callback");
    expect(within(dialog).getByLabelText("Open in new tab")).toBeChecked();
  });

  it("closes only once and removes its keydown listener", async () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const { dialog, user } = openLinkDialog();
    const keydownHandlers = add.mock.calls.filter(([type]) => type === "keydown").map(([, h]) => h);
    expect(keydownHandlers).toHaveLength(1);

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(remove).toHaveBeenCalledWith("keydown", keydownHandlers[0]);
    const removals = remove.mock.calls.filter(([type, h]) => type === "keydown" && h === keydownHandlers[0]);
    // A later Escape must not run close again
    fireEvent.keyDown(document, { key: "Escape" });
    expect(remove.mock.calls.filter(([type, h]) => type === "keydown" && h === keydownHandlers[0])).toHaveLength(
      removals.length
    );
  });

  it("closes an open dialog when the editor unmounts", () => {
    const { unmount } = openLinkDialog();
    expect(openDialogs()).toHaveLength(1);
    unmount();
    expect(openDialogs()).toHaveLength(0);
    expect(backdrops()).toHaveLength(0);
  });

  it("uses unique ids for each dialog instance", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <HtmlEditor label="First" value="<p>one</p>" />
        <HtmlEditor label="Second" value="<p>two</p>" />
      </div>
    );
    const [firstLink, secondLink] = screen.getAllByRole("button", { name: LINK });

    placeCaret(firstText(screen.getByRole("textbox", { name: "First" })), 1);
    fireEvent.mouseDown(firstLink);
    fireEvent.click(firstLink);
    const firstId = screen.getByLabelText("URL").id;
    await user.keyboard("{Escape}");

    placeCaret(firstText(screen.getByRole("textbox", { name: "Second" })), 1);
    fireEvent.mouseDown(secondLink);
    fireEvent.click(secondLink);
    const secondId = screen.getByLabelText("URL").id;

    expect(firstId).not.toBe(secondId);
    expect(document.querySelectorAll(`[id="${secondId}"]`)).toHaveLength(1);
  });
});

describe("HtmlEditor - Image dialog", () => {
  afterEach(() => {
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());
    window.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  function openImageDialog(props: Partial<EditorProps> = {}) {
    const utils = renderEditor(props);
    placeCaret(firstText(utils.editor), 5);
    const trigger = clickToolbar(IMAGE);
    const dialog = screen.getByRole("dialog", { name: "Insert Image" });
    return { ...utils, trigger, dialog };
  }

  it("has dialog semantics, an accessible name and labelled inputs", () => {
    const { dialog } = openImageDialog();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(within(dialog).getByLabelText("Image URL")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Alt Text (Accessibility)")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Caption (Optional)")).toBeInTheDocument();
    expect(openDialogs()).toHaveLength(1);
    expect(backdrops()).toHaveLength(1);
  });

  it("moves initial focus to the Image URL input", () => {
    const { dialog } = openImageDialog();
    expect(within(dialog).getByLabelText("Image URL")).toHaveFocus();
  });

  it("traps Tab and Shift+Tab", async () => {
    const { dialog, user } = openImageDialog();
    const src = within(dialog).getByLabelText("Image URL");
    const insert = within(dialog).getByRole("button", { name: "Insert" });
    await user.tab({ shift: true });
    expect(insert).toHaveFocus();
    await user.tab();
    expect(src).toHaveFocus();
  });

  it.each([
    ["Escape", async (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
    [
      "Cancel",
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole("button", { name: "Cancel" })),
    ],
    ["backdrop", async () => act(() => void fireEvent.click(backdrops()[0]))],
  ])("%s closes and returns focus to the Image toolbar button", async (_label, dismiss) => {
    const { trigger, user } = openImageDialog();
    await dismiss(user);
    expect(openDialogs()).toHaveLength(0);
    expect(backdrops()).toHaveLength(0);
    expect(trigger).toHaveFocus();
  });

  it("shows an accessible error when the URL is empty", async () => {
    const { dialog, editor, user } = openImageDialog();
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));
    const alert = within(dialog).getByRole("alert");
    expect(alert).toHaveTextContent("Image URL is required");
    const src = within(dialog).getByLabelText("Image URL");
    expect(src).toHaveAttribute("aria-invalid", "true");
    expect(src).toHaveAttribute("aria-describedby", alert.id);
    expect(editor.querySelector("img")).toBeNull();
  });

  it("inserts an image with alt text and returns focus to the trigger", async () => {
    const { dialog, trigger, editor, onChange, user } = openImageDialog();
    await user.type(within(dialog).getByLabelText("Image URL"), "https://example.com/a.png");
    await user.type(within(dialog).getByLabelText("Alt Text (Accessibility)"), "A picture");
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));

    const img = editor.querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://example.com/a.png");
    expect(img).toHaveAttribute("alt", "A picture");
    expect(onChange.mock.calls[onChange.mock.calls.length - 1]?.[0]).toContain("https://example.com/a.png");
    expect(trigger).toHaveFocus();
  });

  it("inserts a figure with caption", async () => {
    const { dialog, editor, user } = openImageDialog();
    await user.type(within(dialog).getByLabelText("Image URL"), "https://example.com/a.png");
    await user.type(within(dialog).getByLabelText("Caption (Optional)"), "Caption text");
    await user.click(within(dialog).getByRole("button", { name: "Insert" }));
    expect(editor.querySelector("figure figcaption")).toHaveTextContent("Caption text");
  });

  it("updates an existing image without inserting a duplicate", async () => {
    const { editor, user } = renderEditor({
      value: '<p><img src="https://example.com/old.png" alt="old"></p>',
    });
    placeCaret(editor.querySelector("p")!, 0);
    clickToolbar(IMAGE);
    const dialog = screen.getByRole("dialog", { name: "Edit Image" });
    const alt = within(dialog).getByLabelText("Alt Text (Accessibility)");
    await user.clear(alt);
    await user.type(alt, "new alt");
    await user.click(within(dialog).getByRole("button", { name: "Update" }));

    const images = editor.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute("alt", "new alt");
  });

  it("populates fields from the onImageInsert callback", () => {
    const onImageInsert = vi.fn((done) =>
      done({ src: "https://cdn.example/x.png", alt: "From picker", caption: "Cap" })
    );
    const { dialog } = openImageDialog({ onImageInsert });
    expect(onImageInsert).toHaveBeenCalledTimes(1);
    expect(within(dialog).getByLabelText("Image URL")).toHaveValue("https://cdn.example/x.png");
    expect(within(dialog).getByLabelText("Alt Text (Accessibility)")).toHaveValue("From picker");
    expect(within(dialog).getByLabelText("Caption (Optional)")).toHaveValue("Cap");
  });
});
