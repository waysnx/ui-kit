import { test, expect } from '@playwright/test';

// Storybook can compile a story on its first request.
test.setTimeout(120_000);

for (const story of ['column-layout', 'nested-grid-layout']) {
  test(`DynamicForm responsive columns - ${story}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/iframe.html?path=/story/components-dynamicform--' + story);
    const row = page.locator('.wx-dynamic-form .wx-df-row').first();
    const columns = row.locator(':scope > .wx-df-col');
    await expect(columns).toHaveCount(2, { timeout: 60_000 });
    const first = columns.nth(0);
    const second = columns.nth(1);
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    const desktopFirst = (await first.boundingBox())!;
    const desktopSecond = (await second.boundingBox())!;
    expect(Math.abs(desktopFirst.y - desktopSecond.y)).toBeLessThan(2);
    await page.setViewportSize({ width: 375, height: 800 });
    await expect.poll(async () => {
      const a = await first.boundingBox();
      const b = await second.boundingBox();
      return !!a && !!b && b.y >= a.y + a.height;
    }).toBe(true);
    const mobileFirst = (await first.boundingBox())!;
    const mobileSecond = (await second.boundingBox())!;
    expect(Math.abs(mobileFirst.width - mobileSecond.width)).toBeLessThan(2);
  });
}

for (const width of [320, 768, 1280]) {
  test(`DynamicForm in modal fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/iframe.html?path=/story/components-dynamicform--responsive-review');
    await page.getByRole('button', { name: 'Open responsive form' }).click();
    const form = page.locator('.wx-dynamic-form');
    await expect(form).toBeVisible();
    await expect(form.getByRole('textbox', { name: 'Contact name' })).toBeVisible();
    const columns = form.locator('.wx-df-row').first().locator(':scope > .wx-df-col');
    const first = (await columns.nth(0).boundingBox())!;
    const second = (await columns.nth(1).boundingBox())!;
    expect(Math.abs(first.y - second.y)).toBeLessThan(2);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await form.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
