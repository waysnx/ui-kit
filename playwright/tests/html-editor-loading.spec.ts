import { test, expect } from '@playwright/test';

test('HtmlEditor loads and accepts keyboard input', async ({ page }) => {
  await page.goto('/iframe.html?path=/story/components-htmleditor--default');
  const editor = page.locator('[contenteditable="true"]').first();
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Test');
  await expect(editor).toContainText('Test');
});
