import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { HtmlEditor } from "../src/components/HtmlEditor/HtmlEditor";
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

describe("HtmlEditor - URL scheme validation", () => {
  afterEach(() => {
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());
    window.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  async function openLinkDialogAndTryInsert(url: string, supportedSchemes?: string[]) {
    const utils = renderEditor(supportedSchemes ? { supportedLinkSchemes: supportedSchemes as any } : {});
    placeCaret(firstText(utils.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog = screen.getByRole("dialog", { name: "Insert Link" });
    const urlInput = within(dialog).getByLabelText("URL");

    await utils.user.type(urlInput, url);
    await utils.user.click(within(dialog).getByRole("button", { name: "Insert" }));

    return { ...utils, dialog };
  }

  it("only 'mailto' configured: accepts mailto:, rejects tel:", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("mailto:test@example.com", ["mailto"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "mailto:test@example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("tel:+1234567890", ["mailto"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("only 'tel' configured: accepts tel:, rejects mailto:", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("tel:+1234567890", ["tel"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "tel:+1234567890");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("mailto:test@example.com", ["tel"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("only 'https' configured: accepts HTTPS, rejects HTTP", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("https://example.com", ["https"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "https://example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("http://example.com", ["https"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("only 'http' configured: accepts HTTP, rejects HTTPS", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("http://example.com", ["http"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "http://example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("https://example.com", ["http"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("relative URLs: accepts when configured, rejects when not", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("../relative/path", ["relative"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "../relative/path");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("../relative/path", ["https"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("anchor links: accepts when configured, rejects when not", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("#section", ["anchor"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "#section");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("#section", ["https"]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("dangerous schemes are always rejected, even when explicitly configured", async () => {
    const { dialog: dialog1 } = await openLinkDialogAndTryInsert("javascript:alert(1)", ["javascript" as any]);
    expect(within(dialog1).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog2 } = await openLinkDialogAndTryInsert("vbscript:msgbox(1)", ["vbscript" as any]);
    expect(within(dialog2).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog3 } = await openLinkDialogAndTryInsert("data:text/html,<script>alert(1)</script>", ["data" as any]);
    expect(within(dialog3).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog4 } = await openLinkDialogAndTryInsert("blob:https://example.com/uuid", ["blob" as any]);
    expect(within(dialog4).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("uppercase schemes are handled correctly", async () => {
    const { editor: editor1 } = await openLinkDialogAndTryInsert("HTTPS://example.com", ["https"]);
    expect(editor1.querySelector("a")).toHaveAttribute("href", "HTTPS://example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { editor: editor2 } = await openLinkDialogAndTryInsert("MAILTO:test@example.com", ["mailto"]);
    expect(editor2.querySelector("a")).toHaveAttribute("href", "MAILTO:test@example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    const { dialog: dialog3 } = await openLinkDialogAndTryInsert("HTTP://example.com", ["https"]);
    expect(within(dialog3).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it("whitespace is trimmed before validation", async () => {
    const { editor } = await openLinkDialogAndTryInsert("  https://example.com  ", ["https"]);
    expect(editor.querySelector("a")).toHaveAttribute("href", "https://example.com");
  });

  it("default configuration supports http, https, relative, and anchor", async () => {
    const utils = renderEditor();
    placeCaret(firstText(utils.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog = screen.getByRole("dialog", { name: "Insert Link" });

    // Test https
    let urlInput = within(dialog).getByLabelText("URL");
    await utils.user.type(urlInput, "https://example.com");
    await utils.user.click(within(dialog).getByRole("button", { name: "Insert" }));
    expect(utils.editor.querySelector("a")).toHaveAttribute("href", "https://example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    // Test http
    const utils2 = renderEditor();
    placeCaret(firstText(utils2.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog2 = screen.getByRole("dialog", { name: "Insert Link" });
    urlInput = within(dialog2).getByLabelText("URL");
    await utils2.user.type(urlInput, "http://example.com");
    await utils2.user.click(within(dialog2).getByRole("button", { name: "Insert" }));
    expect(utils2.editor.querySelector("a")).toHaveAttribute("href", "http://example.com");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    // Test relative
    const utils3 = renderEditor();
    placeCaret(firstText(utils3.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog3 = screen.getByRole("dialog", { name: "Insert Link" });
    urlInput = within(dialog3).getByLabelText("URL");
    await utils3.user.type(urlInput, "./relative");
    await utils3.user.click(within(dialog3).getByRole("button", { name: "Insert" }));
    expect(utils3.editor.querySelector("a")).toHaveAttribute("href", "./relative");
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());

    // Test anchor
    const utils4 = renderEditor();
    placeCaret(firstText(utils4.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog4 = screen.getByRole("dialog", { name: "Insert Link" });
    urlInput = within(dialog4).getByLabelText("URL");
    await utils4.user.type(urlInput, "#anchor");
    await utils4.user.click(within(dialog4).getByRole("button", { name: "Insert" }));
    expect(utils4.editor.querySelector("a")).toHaveAttribute("href", "#anchor");

    // Verify mailto is supported by default
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());
    const utils5 = renderEditor();
    placeCaret(firstText(utils5.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog5 = screen.getByRole("dialog", { name: "Insert Link" });
    urlInput = within(dialog5).getByLabelText("URL");
    await utils5.user.type(urlInput, "mailto:test@example.com");
    await utils5.user.click(within(dialog5).getByRole("button", { name: "Insert" }));
    expect(utils5.editor.querySelector("a")).toHaveAttribute("href", "mailto:test@example.com");

    // Verify tel is NOT supported by default
    cleanup();
    document.querySelectorAll(".wx-htmleditor-dialog, .wx-htmleditor-dialog-backdrop").forEach((n) => n.remove());
    const utils6 = renderEditor();
    placeCaret(firstText(utils6.editor), 5);
    fireEvent.mouseDown(screen.getByRole("button", { name: LINK }));
    fireEvent.click(screen.getByRole("button", { name: LINK }));
    const dialog6 = screen.getByRole("dialog", { name: "Insert Link" });
    urlInput = within(dialog6).getByLabelText("URL");
    await utils6.user.type(urlInput, "tel:+1234567890");
    await utils6.user.click(within(dialog6).getByRole("button", { name: "Insert" }));
    expect(within(dialog6).getByRole("alert")).toHaveTextContent("URL scheme not supported");
  });

  it.each([
    "https:",
    "https://",
    "https:invalid",
    "https:/example.com",
    "https:///example.com",
    "https://?query=value",
    "https://#section",
    "https://exa mple.com",
    "http:",
    "http://",
    "http:invalid",
    "http:/example.com",
  ])("rejects malformed HTTP/HTTPS URL: %s", async (url) => {
    const { editor, dialog } = await openLinkDialogAndTryInsert(url, ["http", "https", "relative"]);

    expect(within(dialog).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    expect(editor.querySelector("a")).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "vbscript:msgbox(1)",
    "data:text/html,test",
    "blob:https://example.com/uuid",
    "ftp://example.com",
    "javascript :alert(1)",
    "java script:alert(1)",
    "1invalid:example",
    "//example.com",
  ])("rejects unsafe or unsupported URL: %s", async (url) => {
    const { editor, dialog } = await openLinkDialogAndTryInsert(url, ["http", "https", "relative", "anchor"]);

    expect(within(dialog).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    expect(editor.querySelector("a")).toBeNull();
  });

  it.each([
    "../relative/path",
    "./relative",
    "/path/to/page",
    "relative-url.html",
    "folder/page.html",
    "folder/page:section",
    "page.html?time=10:30",
    "page.html#section:1",
  ])("accepts valid relative URL: %s", async (url) => {
    const { editor } = await openLinkDialogAndTryInsert(url, ["relative"]);

    expect(editor.querySelector("a")).toHaveAttribute("href", url);
  });

  it.each([
    "#section",
    "#section:1",
  ])("accepts valid anchor link: %s", async (url) => {
    const { editor } = await openLinkDialogAndTryInsert(url, ["anchor"]);

    expect(editor.querySelector("a")).toHaveAttribute("href", url);
  });

  it.each([
    "javascript:alert(1)\t",
    "javascript:alert(1)\n",
    "javascript:alert(1)\r",
    "data:text/html,test\t",
    "vbscript:msgbox(1)\n",
    "blob:https://example.com/uuid\r",
    "javascript:\talert(1)",
    "data:\ntext/html,test",
    "vbscript:\rmsgbox(1)",
  ])("rejects dangerous scheme with embedded control character: %s", async (url) => {
    const { editor, dialog } = await openLinkDialogAndTryInsert(url, ["http", "https", "relative", "anchor"]);

    expect(within(dialog).getByRole("alert")).toHaveTextContent("URL scheme not supported");
    expect(editor.querySelector("a")).toBeNull();
  });
});
