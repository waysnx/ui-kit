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

  test('renders an accessible text input that accepts focus', async ({ page }) => {
    await page.goto('/iframe.html?id=components-datetimepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeVisible({ timeout: 15000 });
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveAttribute('placeholder', /\S/);
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('accepts and clears a formatted value', async ({ page }) => {
    await page.goto('/iframe.html?id=components-datetimepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.fill('12/25/2025 10:30 AM');
    await expect(input).toHaveValue('12/25/2025 10:30 AM');
    await input.clear();
    await expect(input).toHaveValue('');
  });
});
