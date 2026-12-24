import { test, expect } from '@playwright/test';

test.describe('Menu navigation', () => {
  test('focus and active state stay on the intended control through four levels', async ({ page }) => {
    await page.goto('/iframe.html?id=navigation-menu--nested-interaction&viewMode=story');
    const nav = page.getByRole('navigation', { name: 'Menu', exact: true });
    await expect(nav).toBeVisible();

    // These story items have no href, so expandable rows are disclosure buttons.
    const workspace = nav.getByRole('button', { name: 'Workspace', exact: true });
    const projects = nav.getByRole('button', { name: 'Projects', exact: true });
    const planning = nav.getByRole('button', { name: 'Planning', exact: true });
    const overview = nav.getByRole('link', { name: 'Overview', exact: true });
    for (const disclosure of [workspace, projects, planning]) {
      await expect(disclosure).toBeVisible();
      if (await disclosure.getAttribute('aria-expanded') !== 'true') {
        await disclosure.click();
      }
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
    }
    await expect(overview).toBeVisible();
    await overview.focus();
    await expect(overview).toBeFocused();
    await overview.click();
    await expect(overview).toHaveAttribute('aria-current', 'page');
    for (const disclosure of [workspace, projects, planning]) {
      await expect(disclosure).not.toHaveAttribute('aria-current', 'page');
    }
    await planning.focus();
    await expect(planning).toBeFocused();
    await page.keyboard.press('Space');
    await expect(planning).toHaveAttribute('aria-expanded', 'false');
    await expect(overview).toBeHidden();
    await page.keyboard.press('Space');
    await expect(planning).toHaveAttribute('aria-expanded', 'true');
    await expect(overview).toBeVisible();
  });
});
