import { test, expect } from '@playwright/test';

const storyUrl = (story: string) => `/iframe.html?path=/story/${story}`;

test.describe('Maps - AddressSelector', () => {
  test('renders search input', async ({ page }) => {
    await page.goto(storyUrl('maps-addressselector--default'));
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
    const input = page.locator('input[aria-label="Address search"]');
    await expect(input).toBeVisible();
  });

  test('shows current location button', async ({ page }) => {
    await page.goto(storyUrl('maps-addressselector--default'));
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
    await expect(page.locator('.wx-adv-address-selector__current-location')).toBeVisible();
  });

  test('shows selected address', async ({ page }) => {
    await page.goto(storyUrl('maps-addressselector--with-selected'));
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
    await expect(page.locator('.wx-adv-address-selector__selected')).toBeVisible();
  });
});

test.describe('Maps - routing provider', () => {
  test('shows only the configured result and clears it when the destination changes', async ({ page }) => {
    await page.goto('/iframe.html?id=maps-distancecalculator--walking-mode&viewMode=story');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.getByText('1 km', { exact: true })).toBeVisible();
    await page.getByLabel('To address').fill('New destination');
    await expect(page.getByText('1 km', { exact: true })).toHaveCount(0);
  });

  test('disables routing without a provider and shows verified totals when configured', async ({ page }) => {
    await page.goto('/iframe.html?id=maps-routeplanner--default&viewMode=story');
    const button = page.getByRole('button', { name: 'Get Directions' });
    await expect(button).toBeDisabled();
    await expect(page.getByText('Route provider unavailable')).toBeVisible();
    await page.goto('/iframe.html?id=maps-routeplanner--with-directions&viewMode=story');
    await button.click();
    await expect(page.getByText('2 km', { exact: true })).toBeVisible();
    await expect(page.getByText('5 min', { exact: true })).toBeVisible();
  });
});
