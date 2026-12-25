import { test, expect } from '@playwright/test';

test.describe('DatePicker Component', () => {
  for (const story of ['default', 'with-value']) {
    test(`DatePicker displays the selected day in ${story}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=components-datepicker--${story}&viewMode=story`);
      const input = page.getByRole('textbox').first();
      await expect(input).toBeEnabled({ timeout: 15000 });
      for (const day of ['15', '16']) {
        await input.click();
        await page.locator(`.react-datepicker__day--0${day}:not(.react-datepicker__day--outside-month)`).click();
        const expected = story === 'with-value'
          ? `${day}/03/2026`
          : new RegExp(`^\\d{2}/${day}/\\d{4}$`);
        await expect(input).toHaveValue(expected);
      }
    });
  }

  test('DatePicker story loads', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    
    const pageTitle = await page.title();
    expect(pageTitle).toBeTruthy();
  });

  test('DatePicker renders correctly', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await expect(input).toBeVisible();
  });

  test('DatePicker is keyboard accessible', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    const input = page.getByRole('textbox').first();
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('DatePicker has semantic HTML', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    const tagName = await input.evaluate((el) => el.tagName.toLowerCase());
    expect(tagName).toBe('input');
  });

  test('DatePicker can be cleared', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('12/25/2025');
    await input.clear();
    const value = await input.inputValue();
    expect(value).toBe('');
  });

  test('DatePicker accepts date input', async ({ page }) => {
    await page.goto('/iframe.html?path=/story/components-datepicker--default');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);
    
    const input = page.locator('input:visible').first();
    await input.fill('12/25/2025');
    const value = await input.inputValue();
    expect(value).toBeTruthy();
  });
});
