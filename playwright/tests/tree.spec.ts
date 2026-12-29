import { test, expect, type Page } from '@playwright/test';

test('Show code includes working Tree handlers and public component names', async ({ page }) => {
  await page.goto('/iframe.html?id=components-tree--docs&viewMode=docs');
  for (const [story, expected] of Object.entries({
    'node-actions': ["name === 'Delete' && node.value === '1'", 'window.confirm', 'window.prompt', 'onNodeClick', 'setData(update(data))'],
    'dynamic-data': ['loadChildren', 'setData', 'Finance'],
    'nested-tree': ['function DepartmentIcon', '<Tree'],
    'selection-modes': ['<Tree', 'selectionMode="multiple"'],
    'permissions': ['<Tree', 'readOnly'],
    'search-and-expansion': ['<Tree', 'defaultExpandAll={false}'],
    'default': ['function DefaultTree', '<DefaultTree'],
  })) {
    // Default appears both as the primary preview and in the stories list.
    const block = page.locator('#anchor--components-tree--' + story).first();
    await block.getByText('Show code', { exact: true }).click();
    const code = block.locator('pre').first();
    await expect(code).toContainText('@waysnx/ui-core');
    for (const text of expected) await expect(code).toContainText(text);
    await expect(code).not.toContainText('=> {}');
  }
});

test('Tree Docs renders the primary preview and responds to repeated control changes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (/maximum update depth|too many re-renders/i.test(message.text())) errors.push(message.text());
  });
  await page.goto('/iframe.html?id=components-tree--docs&viewMode=docs');
  const preview = page.locator('[data-tree-story="components-tree--default"]').first();
  const checks = preview.getByRole('checkbox');
  await expect(checks).toHaveCount(6, { timeout: 15000 });
  // Docs mounts the other previews after the primary one. Wait for the last
  // example before changing args so initialization cannot reset the control.
  await expect(page.locator('[data-tree-story="components-tree--dynamic-data"] [role="tree"]')).toBeVisible({ timeout: 15000 });
  const mode = page.locator('#control-selectionMode');
  await mode.selectOption({ label: 'none' });
  await expect(checks).toHaveCount(0);
  await page.locator('label[for="control-showIcons"]').click();
  await expect(preview.locator('.wx-tree-icon')).toHaveCount(6);
  await mode.selectOption({ label: 'checkbox' });
  await expect(checks).toHaveCount(6);
  await checks.first().check();
  await expect(checks.last()).toBeChecked();
  expect(errors).toEqual([]);
});

async function open(page: Page, story = 'tree--default') {
  await page.goto('/iframe.html?id=components-' + story + '&viewMode=story');
  await expect(page.getByRole('tree').first()).toBeVisible({ timeout: 20000 });
}

test('cascades checks and restores mixed ancestors', async ({ page }) => {
  await open(page);
  const root = page.getByRole('checkbox', { name: 'Root' });
  await root.check();
  const child = page.getByRole('checkbox', { name: 'Grandchild 1' });
  await expect(child).toBeChecked();
  await child.uncheck();
  await expect(root).toBeChecked({ indeterminate: true });
  await expect(page.getByRole('checkbox', { name: 'Child 1', exact: true })).toBeChecked({ indeterminate: true });
  await child.check();
  await expect(root).toBeChecked();
});

test('supports visible row keyboard navigation and activation', async ({ page }) => {
  await open(page);
  const root = page.getByRole('treeitem', { name: 'Root' });
  await root.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(root).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('treeitem', { name: 'Child 1', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(root).toHaveAttribute('aria-checked', 'mixed');
  await page.keyboard.press('End');
  await expect(page.getByRole('treeitem', { name: 'Grandchild 3' })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(root).toBeFocused();
});

test('search restores expansion and retains selection', async ({ page }) => {
  await open(page, 'tree--search-and-expansion');
  const search = page.getByRole('searchbox');
  await search.fill('GRANDCHILD 3');
  await page.getByRole('checkbox', { name: 'Grandchild 3' }).check();
  await expect(page.getByText('Grandchild 1')).toHaveCount(0);
  await search.clear();
  await expect(page.getByText('Grandchild 3')).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand all' }).click();
  await expect(page.getByRole('checkbox', { name: 'Grandchild 3' })).toBeChecked();
});

test('hover actions add, edit and delete independently of selection', async ({ page }) => {
  await open(page, 'tree--node-actions');
  const root = page.getByRole('treeitem', { name: 'Root' });
  await page.getByText('Root', { exact: true }).hover();
  await expect(root.locator('.wx-tree-actions').first()).toHaveCSS('opacity', '1');
  page.once('dialog', dialog => dialog.accept('New team'));
  await page.getByRole('button', { name: 'Add Root' }).click();
  await expect(root).toHaveAttribute('aria-selected', 'false');
  await page.getByText('New team').hover();
  page.once('dialog', dialog => dialog.accept('Sales'));
  await page.getByRole('button', { name: 'Edit New team' }).click();
  await page.getByText('Sales', { exact: true }).click();
  await expect(page.locator('output')).toHaveText('Selected Sales');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete Sales' }).click();
  await expect(page.getByText('Sales', { exact: true })).toHaveCount(0);
});

test('duplicate values in separate trees remain isolated', async ({ page }) => {
  await open(page, 'tree--permissions');
  const editable = page.getByRole('tree', { name: 'Editable' });
  await editable.getByText('Edit', { exact: true }).click();
  await expect(editable.getByRole('checkbox', { name: 'Users' })).toBeChecked();
  await expect(editable.getByRole('checkbox', { name: 'Delete' })).toBeDisabled();
  const locked = page.getByRole('tree', { name: 'Read only' }).getByRole('checkbox', { name: 'Edit' });
  await expect(locked).toBeDisabled();
  await expect(locked).not.toBeChecked();
});

test('loads children on demand and replaces the data source', async ({ page }) => {
  await open(page, 'tree--dynamic-data');
  await page.getByRole('button', { name: 'Expand Departments' }).click();
  await expect(page.getByText('Finance')).toBeVisible();
  await page.getByText('Replace data').click();
  await expect(page.getByText('Replacement')).toBeVisible();
  await expect(page.getByText('Finance')).toHaveCount(0);
});

test('form submits numeric leaf IDs', async ({ page }) => {
  await open(page, 'dynamicform--tree-permissions');
  await expect(page.getByRole('checkbox', { name: 'View' })).toBeChecked();
  await page.getByRole('checkbox', { name: 'Edit' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.locator('output')).toHaveText('{"permissions":[1,2]}');
});

test('leaf rows leave a single gap before the label or checkbox', async ({ page }) => {
  await open(page, 'tree--selection-modes');
  for (const mode of ['none', 'single', 'multiple', 'checkbox']) {
    const tree = page.getByRole('tree', { name: mode, exact: true });
    await tree.getByRole('button', { name: 'Expand Child 1' }).click();
    const row = tree.getByText('Grandchild 1', { exact: true }).locator('..');
    for (const dir of ['ltr', 'rtl']) {
      const spacing = await row.evaluate((el, direction) => {
        el.closest<HTMLElement>('[role="tree"]')!.dir = direction;
        const parent = el.closest('ul')!.parentElement!.querySelector('.wx-tree-node-content')!;
        const parentFirst = parent.querySelector('.wx-tree-checkbox, .wx-tree-label')!.getBoundingClientRect();
        const first = el.querySelector('.wx-tree-checkbox, .wx-tree-label')!.getBoundingClientRect();
        const bounds = el.getBoundingClientRect();
        return {
          indent: direction === 'rtl' ? parentFirst.right - first.right : first.left - parentFirst.left,
          expectedIndent: parseFloat(getComputedStyle(parent.parentElement!).paddingInlineStart),
          gap: parseFloat(getComputedStyle(el).columnGap),
          offset: direction === 'rtl' ? bounds.right - first.right : first.left - bounds.left,
        };
      }, dir);
      expect(spacing.offset).toBeCloseTo(spacing.gap);
      expect(spacing.indent).toBeCloseTo(spacing.expectedIndent);
    }
  }
});

test('four levels respect indentation, theme colors and RTL direction', async ({ page }) => {
  await open(page, 'tree--nested-tree');
  const tree = page.getByRole('tree');
  const icons = tree.locator('.wx-tree-icon svg');
  await expect(icons).toHaveCount(5);
  for (const icon of await icons.all()) await expect(icon).toBeVisible();
  await page.emulateMedia({ colorScheme: 'dark' });
  const root = tree.getByText('Organization', { exact: true });
  const leaf = tree.getByText('Accounting', { exact: true });
  await leaf.hover();
  const text = 'rgb(226, 232, 240)';
  await expect(leaf).toHaveCSS('color', text);
  await expect(page.getByText('Departments', { exact: true })).toHaveCSS('color', text);
  await expect(icons.first()).toHaveCSS('color', text);
  await expect(tree.locator('.wx-tree-expand-btn').first()).toHaveCSS('color', text);
  await expect(leaf.locator('..')).toHaveCSS('background-color', 'rgb(51, 65, 85)');
  expect(await tree.locator('.wx-tree-children > li').first().evaluate(el =>
    getComputedStyle(el, '::before').borderInlineStartColor)).toBe('rgb(100, 116, 139)');
  await leaf.click();
  await expect(leaf).toHaveCSS('color', text);
  await expect(leaf.locator('..')).not.toHaveCSS('background-color', 'rgb(51, 65, 85)');
  await expect(root.locator('..')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const boxes = tree.getByRole('checkbox');
  const positions = () => boxes.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().x));
  const left = await positions();
  expect(left[3]).toBeGreaterThan(left[2]);
  expect(left[3]).toBe(left[4]);
  await tree.evaluate(element => element.dir = 'rtl');
  const right = await positions();
  expect(right[3]).toBeLessThan(right[2]);
  expect(right[3]).toBe(right[4]);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(leaf).toHaveCSS('color', 'rgb(30, 41, 59)');
  await page.goto('/iframe.html?id=components-tree--nested-tree&viewMode=story&args=showIcons:false');
  await expect(tree.getByText('Accounting')).toBeVisible();
  await expect(icons).toHaveCount(0);
});

test('dark search and action controls follow the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, 'tree--search-and-expansion');
  await expect(page.getByRole('searchbox')).toHaveCSS('background-color', 'rgb(30, 41, 59)');
  await expect(page.getByRole('button', { name: 'Expand all' })).toHaveCSS('color', 'rgb(226, 232, 240)');
  await open(page, 'tree--node-actions');
  await page.getByText('Child 1', { exact: true }).hover();
  await expect(page.getByRole('button', { name: 'Edit Child 1', exact: true })).toHaveCSS('color', 'rgb(226, 232, 240)');
  await expect(page.getByRole('button', { name: 'Delete Child 1', exact: true })).toHaveCSS('color', 'rgb(252, 165, 165)');
});

test('action menu opens by keyboard and closes on Escape', async ({ page }) => {
  await page.goto('/iframe.html?id=components-tree--node-actions&viewMode=story&args=actionDisplay:menu');
  const trigger = page.getByRole('button', { name: 'Actions Root' });
  await trigger.press('Enter');
  const edit = page.getByRole('button', { name: 'Edit Root' });
  await expect(edit).toBeVisible();
  await edit.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(edit).toHaveCount(0);
});
