import { test, expect } from '@playwright/test';

test.describe('Alert Component', () => {
  test('default alert renders and is visible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();
  });

  test('close button is visible by default', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = page.getByRole('button', { name: /close alert/i });
    await expect(closeButton).toBeVisible();
  });

  test('clicking close removes the alert', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = page.getByRole('button', { name: /close alert/i });
    await closeButton.click();

    await expect(alert).not.toBeVisible();
  });

  test('auto-dismiss story dismisses after configured duration', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--autodismiss');
    await page.waitForLoadState('domcontentloaded');

    // Verify alert doesn't exist initially
    const alerts = page.getByRole('status');
    const count = await alerts.count();
    expect(count).toBe(0);

    // Click show button to display alert
    const showButton = page.getByRole('button', { name: /show alert again/i });
    await showButton.click();

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    // Wait for auto-dismiss with retrying assertion
    await expect(alert).not.toBeVisible({ timeout: 5000 });
  });

  test('all severity examples render correctly', async ({ page }) => {
    // Test Info
    await page.goto('/iframe.html?path=/story/components-alert--info');
    await page.waitForLoadState('domcontentloaded');
    let alert = page.locator('.wx-alert-info').first();
    await expect(alert).toBeVisible();

    // Test Success
    await page.goto('/iframe.html?path=/story/components-alert--success');
    await page.waitForLoadState('domcontentloaded');
    alert = page.locator('.wx-alert-success').first();
    await expect(alert).toBeVisible();

    // Test Warning
    await page.goto('/iframe.html?path=/story/components-alert--warning');
    await page.waitForLoadState('domcontentloaded');
    alert = page.locator('.wx-alert-warning').first();
    await expect(alert).toBeVisible();

    // Test Error
    await page.goto('/iframe.html?path=/story/components-alert--error');
    await page.waitForLoadState('domcontentloaded');
    alert = page.locator('.wx-alert-error').first();
    await expect(alert).toBeVisible();
  });

  test('alert without close button has no visible close button', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--withoutclosebutton');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = page.getByRole('button', { name: /close alert/i });
    await expect(closeButton).toHaveCount(0);
  });

  test('close button is keyboard accessible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = page.getByRole('button', { name: /close alert/i });
    await closeButton.focus();

    // Verify button has focus
    await expect(closeButton).toBeFocused();

    // Press Enter to activate
    await page.keyboard.press('Enter');

    // Alert should be dismissed
    await expect(alert).not.toBeVisible();
  });

  test('backward compatibility - type prop works', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--backwardcompatibility');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.locator('.wx-alert-warning').first();
    await expect(alert).toBeVisible();
  });

  test('with children renders custom content', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--withchildren');
    await page.waitForLoadState('domcontentloaded');

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const customText = page.locator('text=Custom content');
    await expect(customText).toBeVisible();
  });
});
