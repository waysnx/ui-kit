import { test, expect } from '@playwright/test';

test.describe('DateTimePicker Component', () => {
  for (const story of ['default', 'with-value']) {
    test(`DateTimePicker updates the displayed selection in ${story}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=components-datetimepicker--${story}&viewMode=story`);
      const input = page.getByRole('textbox');
      await expect(input).toBeEnabled({ timeout: 15000 });
      await expect(input).toHaveValue(story === 'default' ? '' : '31/03/2026 14:30');
      await input.click();
      await page.locator('.react-datepicker__day--015:not(.react-datepicker__day--outside-month)').click();
      const time = story === 'default' ? /^3:15 PM$/ : /^15:15$/;
      await page.locator('.react-datepicker__time-list-item').filter({ hasText: time }).click();
      await expect(input).toHaveValue(story === 'default'
        ? /^\d{2}\/15\/\d{4} 3:15 PM$/
        : '15/03/2026 15:15');
    });
  }

  test('DateTimePicker story loads', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    
    const pageTitle = await page.title();
    expect(pageTitle).toBeTruthy();
  });

  test('DateTimePicker renders correctly', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await expect(input).toBeVisible();
  });

  test('DateTimePicker is keyboard accessible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    const input = page.getByRole('textbox').first();
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('DateTimePicker has semantic HTML', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    const tagName = await input.evaluate((el) => el.tagName.toLowerCase());
    expect(tagName).toBe('input');
  });

  test('DateTimePicker accepts datetime input', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('12/25/2025 10:30 AM');
    const value = await input.inputValue();
    expect(value).toBeTruthy();
  });

  test('DateTimePicker can be cleared', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datetimepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('12/25/2025 10:30 AM');
    await input.clear();
    const value = await input.inputValue();
    expect(value).toBe('');
  });
});
