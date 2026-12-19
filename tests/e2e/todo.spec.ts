import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, openSettings, openWidgetSettings, test } from './fixtures';

const list = (page: Page) => page.getByRole('list', { name: 'Tasks' });
const tasks = (page: Page) => list(page).getByRole('listitem');

async function add(page: Page, text: string) {
	await page.getByLabel('New task').fill(text);
	await page.getByLabel('New task').press('Enter');
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	await add(page, 'milk');
	await add(page, 'bread');
});

test('adds, finishes and filters tasks, and remembers them', async ({ page }) => {
	await page.getByRole('checkbox', { name: 'Done: milk' }).click();
	await page.reload();
	// Finished tasks move down.
	await expect(tasks(page)).toHaveText(['bread', 'milk']);
	await expect(page.getByText('1 left')).toBeVisible();

	await page.getByRole('button', { name: 'Open', exact: true }).click();
	await expect(tasks(page)).toHaveText(['bread']);
	await page.getByRole('button', { name: 'All', exact: true }).click();
	await page.getByRole('button', { name: 'Clear finished' }).click();
	await expect(tasks(page)).toHaveText(['bread']);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(tasks(page)).toHaveCount(2);
});

test('edits the text and due date, stars and deletes', async ({ page }) => {
	await list(page).getByRole('button', { name: 'milk', exact: true }).click();
	await page.getByRole('textbox', { name: 'Task', exact: true }).fill('oat milk');
	await page.getByLabel('Due date').fill('2020-03-01');
	await page.getByRole('textbox', { name: 'Task', exact: true }).press('Enter');
	await page.getByRole('button', { name: 'Important: oat milk' }).click();
	await page.reload();
	await expect(tasks(page).first()).toContainText('oat milk');
	await expect(tasks(page).first()).toContainText('2020');
	await expect(page.getByRole('button', { name: 'Important: oat milk' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);

	await list(page)
		.getByRole('button', { name: /^oat milk/ })
		.click();
	await page.getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(tasks(page)).toHaveText(['bread']);
});

test('reorders with the keyboard', async ({ page }) => {
	await page.getByLabel('Move milk').focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Enter');
	await expect(tasks(page)).toHaveText(['bread', 'milk']);
	await page.reload();
	await expect(tasks(page)).toHaveText(['bread', 'milk']);
});

test('carries the tasks in an export', async ({ page }) => {
	await openSettings(page, 'Backup');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export' }).click();
	const path = await (await download).path();
	expect(JSON.parse(await readFile(path, 'utf8')).files.todo).toHaveLength(2);

	await page.evaluate(() => localStorage.removeItem('todoList'));
	await page.reload();
	await expect(tasks(page)).toHaveCount(0);
	await openSettings(page, 'Backup');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: await readFile(path)
	});
	await expect(tasks(page)).toHaveText(['milk', 'bread']);
});

test('keeps a bookmark dragged over the list among the bookmarks', async ({ page }) => {
	const icon = page.getByRole('link', { name: 'google', exact: true });
	const from = (await icon.boundingBox())!;
	const to = (await list(page).boundingBox())!;
	await page.mouse.move(from.x + 20, from.y + 20);
	await page.mouse.down();
	await page.mouse.move(to.x + 30, to.y + 20, { steps: 20 });
	await page.waitForTimeout(400);
	await page.mouse.up();
	await expect(tasks(page)).toHaveText(['milk', 'bread']);
	await expect(icon).toBeVisible();
});

test('sorts by due date when asked, and numbers the tasks as they are listed', async ({ page }) => {
	await add(page, 'eggs');
	const input = page.locator('#search-bar-input');
	const run = async (line: string) => {
		await input.fill(line);
		await input.press('Enter');
		await expect(page.getByRole('search')).toHaveAttribute('aria-busy', 'false');
	};
	// Listed as milk, bread, eggs.
	await run('/todo:due 3 2026-02-01');
	await run('/todo:due 1 2026-03-01');
	await expect(tasks(page)).toHaveCount(3);
	await expect(page.getByLabel('Move milk')).toBeAttached();

	await openWidgetSettings(page, 'To-do list');
	await page.locator('#todo-sort').click();
	await page.getByRole('option', { name: 'Due date' }).click();
	await page.getByRole('button', { name: 'Close settings' }).click();

	// The soonest first, and the one with no date last. Nothing can be dragged.
	await expect(tasks(page).first()).toContainText('eggs');
	await expect(tasks(page).nth(1)).toContainText('milk');
	await expect(tasks(page).nth(2)).toContainText('bread');
	await expect(page.getByLabel(/^Move /)).toHaveCount(0);
	const numbers = () =>
		tasks(page).evaluateAll((items) => items.map((li) => (li as HTMLElement).dataset.number));
	await expect.poll(numbers).toEqual(['1', '2', '3']);

	// A command names the task by the number on the screen.
	await run('/todo:check 1');
	await expect(page.getByRole('checkbox', { name: 'Done: eggs' })).toBeChecked();
	await expect(tasks(page).last()).toContainText('eggs');

	// It is remembered, and going back to one's own order brings the handles back.
	await page.reload();
	await expect(tasks(page).first()).toContainText('milk');
	await openWidgetSettings(page, 'To-do list');
	await page.locator('#todo-sort').click();
	await page.getByRole('option', { name: 'My own order' }).click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	await expect(page.getByLabel(/^Move /)).toHaveCount(3);
	await expect(tasks(page).first()).toContainText('milk');
});
