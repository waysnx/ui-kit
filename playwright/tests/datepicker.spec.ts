import { test, expect } from '@playwright/test';

test.describe('DatePicker Component', () => {
  for (const story of ['default', 'with-value']) {
    test(`DatePicker displays the selected day in ${story}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=components-datepicker--${story}&viewMode=story`);
      const input = page.getByRole('textbox');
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

  test('renders an accessible text input that accepts focus', async ({ page }) => {
    await page.goto('/iframe.html?id=components-datepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeVisible({ timeout: 15000 });
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveAttribute('placeholder', /\S/);
    await input.focus();
    await expect(input).toBeFocused();
  });

  test('accepts and clears a formatted value', async ({ page }) => {
    await page.goto('/iframe.html?id=components-datepicker--default&viewMode=story');
    const input = page.getByRole('textbox');
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.fill('12/25/2025');
    await expect(input).toHaveValue('12/25/2025');
    await input.clear();
    await expect(input).toHaveValue('');
  });
});
