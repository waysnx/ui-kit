import { test, expect } from '@playwright/test';

const compactStory = '/iframe.html?id=navigation-sidebar--compact-navigation&viewMode=story';

test.describe('Sidebar navigation', () => {
  test('collapsed sidebar can expand nested navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto(compactStory);
    const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
    const expand = sidebar.getByRole('button', { name: 'Expand sidebar' });
    await expect(expand).toBeVisible();

    const workspace = sidebar.getByRole('button', { name: 'Workspace', exact: true });
    await expect(workspace).toBeVisible();
    await workspace.click();
    const projects = sidebar.getByRole('button', { name: 'Projects', exact: true });
    await expect(projects).toBeVisible();
    await projects.click();
    await expect(sidebar.getByRole('link', { name: 'Overview', exact: true })).toBeVisible();

    await expand.click();
    await expect(sidebar.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  });

  test('compact toggle stays inside the sidebar and leaf rows share padding', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto(compactStory);
    const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
    const toggle = sidebar.getByRole('button', { name: 'Expand sidebar' });
    await expect(toggle).toBeVisible();
    const outer = await sidebar.boundingBox();
    const button = await toggle.boundingBox();
    expect(outer).not.toBeNull();
    expect(button).not.toBeNull();
    expect(button!.x).toBeGreaterThanOrEqual(outer!.x);
    expect(button!.x + button!.width).toBeLessThanOrEqual(outer!.x + outer!.width);

    await toggle.click();
    await expect(sidebar.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
    const home = sidebar.getByRole('link', { name: 'Home', exact: true });
    const settings = sidebar.getByRole('link', { name: 'Settings', exact: true });
    await expect(home).toBeVisible();
    await expect(settings).toBeVisible();
    // Wait for both values to settle. Do not freeze a single interpolated value.
    await expect.poll(async () => {
      const values = await Promise.all([home, settings].map(link =>
        link.evaluate(el => getComputedStyle(el).paddingLeft)
      ));
      return values[0] === values[1] && parseFloat(values[0]) > 0;
    }).toBe(true);
  });

  test('mobile navigation opens and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 750 });
    await page.goto(compactStory);
    const open = page.getByRole('button', { name: 'Open sidebar', exact: true });
    await expect(open).toBeVisible();
    await open.click();
    const sidebar = page.getByRole('complementary', { name: 'Sidebar navigation' });
    const close = sidebar.getByRole('button', { name: 'Close sidebar', exact: true });
    await expect(close).toBeVisible();
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(open).toBeVisible();
    await expect(open).toBeFocused();
    await expect(sidebar).toBeHidden();

    await open.click();
    await expect(close).toBeFocused();
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(sidebar.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    await page.setViewportSize({ width: 375, height: 750 });
    await expect(open).toBeVisible();
    await expect(sidebar).toBeHidden();
  });
});
