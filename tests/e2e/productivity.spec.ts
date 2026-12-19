import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const widget = (page: Page) => page.locator('[data-widget=productivity]');
const onPage = (page: Page) => widget(page).getByRole('listitem');
const app = (page: Page) => page.locator('[data-applet=productivity]');
const inList = (page: Page) => app(page).getByRole('complementary').getByRole('listitem');

async function seed(page: Page, notes: object[]) {
	await page.evaluate(
		(value) => localStorage.setItem('productivityNotes', JSON.stringify(value)),
		notes
	);
	await page.reload();
}

const now = Date.now();
const trip = { id: 'a', kind: 'text', title: 'Trip ideas', body: 'Lisbon in May', updated: now };
const chores = {
	id: 'b',
	kind: 'list',
	title: 'Chores',
	items: [
		{ id: '1', text: 'Buy milk', done: true },
		{ id: '2', text: 'Call the plumber', done: false }
	],
	updated: now - 1000
};

async function closeApp(page: Page) {
	await page.keyboard.press('Escape');
	await expect(app(page)).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('the widget lists the notes, and a click opens the one chosen, or the app', async ({
	page
}) => {
	await seed(page, [chores, trip]);
	// The latest first, each with the start of its text or how far it is.
	await expect(onPage(page)).toHaveText([/Trip ideas\s*Lisbon in May/, /Chores\s*1 of 2 done/]);

	await onPage(page).filter({ hasText: 'Chores' }).click();
	await expect(app(page)).toBeVisible();
	await expect(app(page).getByRole('textbox', { name: 'Title' })).toHaveValue('Chores');
	await closeApp(page);

	await widget(page).getByRole('heading', { name: 'Notes' }).click();
	await expect(app(page)).toBeVisible();
	await expect(app(page).getByRole('textbox', { name: 'Title' })).toHaveValue('Trip ideas');
});

test('writes a note that is saved as it is typed, and kept', async ({ page }) => {
	await widget(page).getByRole('button', { name: 'New note' }).click();
	await expect(app(page).getByRole('textbox', { name: 'Title' })).toBeFocused();
	await page.keyboard.type('Groceries');
	await page.keyboard.press('Enter');
	await page.keyboard.type('oat milk and bread');
	await closeApp(page);
	await expect(onPage(page)).toHaveText([/Groceries\s*oat milk and bread/]);
	await page.reload();
	await expect(onPage(page)).toHaveText([/Groceries\s*oat milk and bread/]);
});

test('a note left empty is not kept', async ({ page }) => {
	await widget(page).getByRole('button', { name: 'New note' }).click();
	await expect(app(page)).toBeVisible();
	await closeApp(page);
	await expect(onPage(page)).toHaveCount(0);
	await expect(widget(page).getByText('No notes yet')).toBeVisible();
});

test('a checklist: items added with Enter, ticked, with the way it is going, and cleared', async ({
	page
}) => {
	await widget(page).getByRole('button', { name: 'Open Notes' }).click();
	await app(page).getByRole('button', { name: 'New checklist' }).click();
	await page.keyboard.type('Packing');
	await app(page).getByRole('button', { name: 'Add item' }).click();
	await page.keyboard.type('Passport');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Charger');
	await app(page).getByRole('checkbox', { name: 'Done: Passport' }).click();
	await expect(
		app(page).getByRole('region', { name: 'Note', exact: true }).getByText('1 of 2 done')
	).toBeVisible();

	await app(page).getByRole('button', { name: 'Clear finished' }).click();
	await expect(app(page).getByRole('textbox', { name: /^Item/ })).toHaveValue('Charger');
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(app(page).getByRole('checkbox', { name: 'Done: Passport' })).toBeChecked();
	await expect(app(page).getByRole('checkbox')).toHaveCount(2);
});
test('searches, pins and deletes with a way back', async ({ page }) => {
	await seed(page, [chores, trip]);
	await widget(page).getByRole('button', { name: 'Open Notes' }).click();
	await app(page).getByRole('searchbox', { name: 'Search notes' }).fill('plumber');
	await expect(inList(page)).toHaveText([/Chores/]);
	await app(page).getByRole('searchbox', { name: 'Search notes' }).fill('zzz');
	await expect(app(page).getByText('No notes match')).toBeVisible();
	await app(page).getByRole('searchbox', { name: 'Search notes' }).fill('');

	await inList(page).filter({ hasText: 'Chores' }).click();
	await app(page).getByRole('button', { name: 'Pin note' }).click();
	// Pinned notes come first.
	await expect(inList(page)).toHaveText([/Chores/, /Trip ideas/]);
	await expect(app(page).getByText('Pinned', { exact: true })).toBeVisible();

	await app(page).getByRole('button', { name: 'Delete note' }).click();
	await expect(inList(page)).toHaveText([/Trip ideas/]);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(inList(page)).toHaveText([/Chores/, /Trip ideas/]);
});

test('carries the notes in an export', async ({ page }) => {
	await seed(page, [chores, trip]);
	await openSettings(page, 'Backup');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export' }).click();
	const path = await (await download).path();
	expect(JSON.parse(await readFile(path, 'utf8')).files.productivity).toHaveLength(2);

	await seed(page, []);
	await expect(onPage(page)).toHaveCount(0);
	await openSettings(page, 'Backup');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: await readFile(path)
	});
	await expect(onPage(page)).toHaveCount(2);
});

test('keeps what the to-do list held: its tasks, its text', async ({ page }) => {
	await page.evaluate(() => {
		localStorage.setItem('todoList', JSON.stringify([{ id: 'a', text: 'old task', done: true }]));
		localStorage.setItem('todoNotes', JSON.stringify('old text'));
	});
	await page.reload();
	await expect(onPage(page)).toHaveText([/To-do\s*All 1 done/, /Notes\s*old text/]);
});

test('keeps a bookmark dragged over the list among the bookmarks', async ({ page }) => {
	await seed(page, [chores, trip]);
	const icon = page.getByRole('link', { name: 'google', exact: true });
	const from = (await icon.boundingBox())!;
	const to = (await widget(page).boundingBox())!;
	await page.mouse.move(from.x + 20, from.y + 20);
	await page.mouse.down();
	await page.mouse.move(to.x + 30, to.y + 20, { steps: 20 });
	await page.waitForTimeout(400);
	await page.mouse.up();
	await expect(onPage(page)).toHaveCount(2);
	await expect(icon).toBeVisible();
});
