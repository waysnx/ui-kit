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

  test('renders an accessible text input that accepts focus', async ({ page }) => {
    await page.goto('/iframe.html?id=components-timepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeVisible({ timeout: 15000 });
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveAttribute('placeholder', /\S/);
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('accepts and clears a formatted value', async ({ page }) => {
    await page.goto('/iframe.html?id=components-timepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.fill('10:30 AM');
    await expect(input).toHaveValue('10:30 AM');
    await input.clear();
    await expect(input).toHaveValue('');
  });
});
