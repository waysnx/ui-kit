import { test, expect } from '@playwright/test';

test.describe('Modal Component', () => {
  test('DynamicForm keeps focus during edits and restores it on close', async ({ page }) => {
    await page.goto('/iframe.html?id=components-dynamicform--in-modal&viewMode=story');
    const opener = page.getByRole('button', { name: 'Open form' });
    await opener.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Edit profile' });
    await expect(dialog).toBeVisible();
    const close = dialog.locator('.wx-modal-close');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).not.toBeFocused();
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    const age = dialog.getByRole('spinbutton', { name: 'Age' });
    await age.click();
    await page.keyboard.type('28');
    await expect(age).toHaveValue('28');
    await expect(age).toBeFocused();

    const department = dialog.getByRole('combobox').first();
    await department.press('Enter');
    await page.keyboard.press('Enter');
    await expect(department).toContainText('Design');
    await expect(department).toBeFocused();

    const skills = dialog.getByRole('combobox').last();
    await skills.press('Enter');
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('checkbox', { name: 'React' })).toBeChecked();
    await expect(skills).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('checkbox', { name: 'TypeScript' })).toBeChecked();
    await expect(skills).toBeFocused();
    await page.keyboard.press('Tab');

    for (const control of [
      dialog.getByRole('radio', { name: 'Email' }),
      dialog.getByRole('checkbox', { name: 'Receive updates' }),
    ]) {
      await control.press('Space');
      await expect(control).toBeChecked();
      await expect(control).toBeFocused();
    }

    // Switch hides its native input, so activate the visible label.
    await dialog.getByText('Active profile', { exact: true }).click();
    await expect(dialog.getByRole('switch', { includeHidden: true })).toBeChecked();
    await expect(opener).not.toBeFocused();

    for (const [name, value] of [['Name', 'Kranti'], ['Notes', 'Hello']]) {
      const field = dialog.getByRole('textbox', { name });
      await field.click();
      // Type into the active element without refocusing the field between keys.
      await page.keyboard.type(value);
      await expect(field).toHaveValue(value);
      await expect(field).toBeFocused();
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test('stacked dialogs trap focus and dismiss one level at a time', async ({ page }) => {
  await page.goto('/iframe.html?id=components-modal--stacked&viewMode=story');
  const opener = page.getByRole('button', { name: 'Edit profile' });
  await opener.press('Enter');
  const profile = page.getByRole('dialog', { name: 'Profile' });
  const review = profile.getByRole('button', { name: 'Review changes' });
  await review.press('Enter');
  const confirm = page.getByRole('dialog', { name: 'Confirm changes' });
  const back = confirm.getByRole('button', { name: 'Go back' });
  const save = confirm.getByRole('button', { name: 'Save' });
  await expect(confirm).toBeVisible();
  await expect(back).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(back).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirm).toBeHidden();
  await expect(profile).toBeVisible();
  await expect(review).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(profile.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(profile).toBeHidden();
  await expect(opener).toBeFocused();
});
