import { test, expect } from '@playwright/test';

for (const story of ['column-layout', 'nested-grid-layout']) {
  test(`DynamicForm responsive columns - ${story}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/iframe.html?path=/story/components-dynamicform--' + story);
    const row = page.locator('.wx-dynamic-form .wx-df-row').first();
    const columns = row.locator(':scope > .wx-df-col');
    await expect(columns).toHaveCount(2);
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
