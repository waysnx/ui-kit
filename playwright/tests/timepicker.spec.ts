import { test, expect } from '@playwright/test';

test.describe('TimePicker Component', () => {
  for (const story of ['default', 'with-value']) {
    test(`TimePicker updates the displayed selection in ${story}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=components-timepicker--${story}&viewMode=story`);
      const input = page.getByRole('textbox');
      await expect(input).toBeEnabled({ timeout: 15000 });
      await expect(input).toHaveValue(story === 'default' ? '' : '14:30');
      await input.click();
      const time = story === 'default' ? /^3:15 PM$/ : /^15:15$/;
      await page.locator('.react-datepicker__time-list-item').filter({ hasText: time }).click();
      await expect(input).toHaveValue(story === 'default'
        ? '3:15 PM'
        : '15:15');
    });
  }

  test('TimePicker story loads', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    
    const pageTitle = await page.title();
    expect(pageTitle).toBeTruthy();
  });

  test('TimePicker renders correctly', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await expect(input).toBeVisible();
  });

  test('TimePicker is keyboard accessible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    const input = page.getByRole('textbox').first();
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('TimePicker has semantic HTML', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    const tagName = await input.evaluate((el) => el.tagName.toLowerCase());
    expect(tagName).toBe('input');
  });

  test('TimePicker accepts time input', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('10:30 AM');
    const value = await input.inputValue();
    expect(value).toBeTruthy();
  });

  test('TimePicker can be cleared', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('10:30 AM');
    await input.clear();
    const value = await input.inputValue();
    expect(value).toBe('');
  });

  test('TimePicker has placeholder', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-timepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    const placeholder = await input.getAttribute('placeholder');
    expect(placeholder).toBeTruthy();
  });
});
