import { test, expect } from '@playwright/test';

test('server grid sorts across pages, retains selection and filters globally', async ({ page }) => {
  await page.goto('/iframe.html?path=/story/components-datagrid--server-side');
  await expect(page.getByText('Alice', { exact: true })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('checkbox', { name: 'Select row a' }).check();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await expect(page.getByText('David', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select row d' }).check();
  await expect(page.getByText('Selected records: Alice, David')).toBeVisible();
  await page.getByRole('columnheader', { name: /Score/ }).click();
  await expect(page.getByRole('columnheader', { name: /Score/ })).toHaveAttribute('aria-sort', /ascending|descending/);
  await expect(page.getByRole('button', { name: '1', exact: true })).toHaveClass(/active/);
  await page.getByPlaceholder(/Search all columns/i).fill('Bob');
  await expect(page.getByText('Bob', { exact: true })).toBeVisible();
  await expect(page.getByText('Alice', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Selected records: Alice, David')).toBeVisible();
});
