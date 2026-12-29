import { test, expect } from '@playwright/test';

test.describe('DateRangePicker Component', () => {
  for (const story of ['default', 'with-value']) {
    test(`DateRangePicker updates the displayed selection in ${story}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=components-daterangepicker--${story}&viewMode=story`);
      const input = page.getByRole('textbox');
      await expect(input).toBeEnabled({ timeout: 15000 });
      await expect(input).toHaveValue(story === 'default' ? '' : '01/03/2026 - 31/03/2026');
      await input.click();
      await page.locator('.react-datepicker__day--015:not(.react-datepicker__day--outside-month)').click();
      await page.locator('.react-datepicker__day--018:not(.react-datepicker__day--outside-month)').click();
      await expect(input).toHaveValue(story === 'default'
        ? /^\d{2}\/15\/\d{4} - \d{2}\/18\/\d{4}$/
        : '15/03/2026 - 18/03/2026');
    });
  }

  test('renders an accessible text input that accepts focus', async ({ page }) => {
    await page.goto('/iframe.html?id=components-daterangepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeVisible({ timeout: 15000 });
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveAttribute('placeholder', /\S/);
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('accepts and clears a formatted value', async ({ page }) => {
    await page.goto('/iframe.html?id=components-daterangepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.fill('12/01/2025 - 12/15/2025');
    await expect(input).toHaveValue('12/01/2025 - 12/15/2025');
    await input.clear();
    await expect(input).toHaveValue('');
  });
});
