import { test, expect } from '@playwright/test';

test.describe('Alert Component', () => {
  test('default alert renders and is visible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default', { waitUntil: 'domcontentloaded' });

    // Wait for story to render (Storybook may still be loading)
    await page.waitForFunction(() => {
      return document.querySelector('[role="status"]') !== null;
    }, { timeout: 10000 });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();
  });

  test('close button is visible by default', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default', { waitUntil: 'domcontentloaded' });

    // Wait for story to render (Storybook may still be loading)
    await page.waitForFunction(() => {
      return document.querySelector('[role="status"]') !== null;
    }, { timeout: 10000 });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    await expect(
      alert.getByRole('button', { name: /close alert/i })
    ).toBeVisible();
  });

  test('clicking close removes the alert', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default', { waitUntil: 'domcontentloaded' });

    // Wait for story to render (Storybook may still be loading)
    await page.waitForFunction(() => {
      return document.querySelector('[role="status"]') !== null;
    }, { timeout: 10000 });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = alert.getByRole('button', { name: /close alert/i });
    await closeButton.click();

    await expect(alert).not.toBeVisible();
  });

  test('auto-dismiss story dismisses after configured duration', async ({ page }) => {
    await page.clock.install();
    await page.goto('/iframe.html?path=/story/components-alert--auto-dismiss', { waitUntil: 'domcontentloaded' });

    // Verify alert doesn't exist initially
    const alerts = page.getByRole('status');
    const count = await alerts.count();
    expect(count).toBe(0);

    // Click show button to display alert
    const showButton = page.getByRole('button', { name: /show alert again/i });
    await showButton.click();

    const alert = page.locator('.wx-alert-success');
    await expect(alert).toBeVisible();

    // Fast forward past the 3000ms auto-dismiss duration
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
  });

  test('all severity examples render correctly', async ({ page }) => {
    // Test Info
    await page.goto('/iframe.html?path=/story/components-alert--info', { waitUntil: 'domcontentloaded' });
    let alert = page.locator('.wx-alert-info').first();
    await expect(alert).toBeVisible();

    // Test Success
    await page.goto('/iframe.html?path=/story/components-alert--success', { waitUntil: 'domcontentloaded' });
    alert = page.locator('.wx-alert-success').first();
    await expect(alert).toBeVisible();

    // Test Warning
    await page.goto('/iframe.html?path=/story/components-alert--warning', { waitUntil: 'domcontentloaded' });
    alert = page.locator('.wx-alert-warning').first();
    await expect(alert).toBeVisible();

    // Test Error
    await page.goto('/iframe.html?path=/story/components-alert--error', { waitUntil: 'domcontentloaded' });
    alert = page.locator('.wx-alert-error').first();
    await expect(alert).toBeVisible();
  });

  test('alert without close button has no visible close button', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--without-close-button', { waitUntil: 'domcontentloaded' });

    // Wait for story to render (Storybook may still be loading)
    await page.waitForFunction(() => {
      return document.querySelector('[role="status"]') !== null;
    }, { timeout: 10000 });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    await expect(
      alert.getByRole('button', { name: /close alert/i })
    ).toHaveCount(0);
  });

  test('close button is keyboard accessible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--default', { waitUntil: 'domcontentloaded' });

    // Wait for story to render (Storybook may still be loading)
    await page.waitForFunction(() => {
      return document.querySelector('[role="status"]') !== null;
    }, { timeout: 10000 });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const closeButton = alert.getByRole('button', { name: /close alert/i });
    await closeButton.focus();

    // Verify button has focus
    await expect(closeButton).toBeFocused();

    // Press Enter to activate
    await page.keyboard.press('Enter');

    // Alert should be dismissed
    await expect(alert).not.toBeVisible();
  });

  test('backward compatibility - type prop works', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--backward-compatibility', { waitUntil: 'domcontentloaded' });

    const alert = page.locator('.wx-alert-warning').first();
    await expect(alert).toBeVisible();
  });

  test('with children renders custom content', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-alert--with-children', { waitUntil: 'domcontentloaded' });

    const alert = page.getByRole('status');
    await expect(alert).toBeVisible();

    const customText = page.locator('text=Custom content');
    await expect(customText).toBeVisible();
  });
});
