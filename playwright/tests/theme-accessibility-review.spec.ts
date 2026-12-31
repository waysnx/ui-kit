import { test, expect } from '@playwright/test';

test('shared themes respect explicit choices and system preference', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/iframe.html?path=/story/components-themereview--shared-themes');
  const scope = page.getByTestId('theme-scope');
  await expect(scope).toBeVisible({ timeout: 60_000 });
  const surface = () => scope.evaluate(el => getComputedStyle(el).getPropertyValue('--wx-color-surface').trim());
  await expect.poll(surface).toBe('#ffffff');
  await page.getByRole('button', { name: 'dark', exact: true }).click();
  await expect.poll(surface).toBe('#111827');
  await page.getByRole('button', { name: 'light', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(surface).toBe('#ffffff');
  await page.getByRole('button', { name: 'system', exact: true }).click();
  await expect.poll(surface).toBe('#111827');
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await expect(page.getByRole('dialog', { name: 'Review dialog' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Review dialog' })).toHaveCount(0);
});
