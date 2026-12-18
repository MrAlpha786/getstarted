import type { Page } from '@playwright/test';
import { addBookmark, drag, expect, finishEditing, startEditing, test } from './fixtures';

const card = (page: Page, name: string) => page.getByRole('list', { name: `${name} bookmarks` });

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	await startEditing(page);
});

test('changes the name and adds a bookmark from just an address', async ({ page }) => {
	await page.getByLabel('Your name').fill('Ada');
	await addBookmark(page, 'General', 'www.example.com');
	await finishEditing(page);

	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');
	await expect(page.getByRole('link', { name: 'example' })).toHaveAttribute(
		'href',
		'https://www.example.com'
	);
});

test('refuses an address that is not a web address', async ({ page }) => {
	await addBookmark(page, 'General', 'javascript:alert(1)', 'bad');
	await expect(page.getByRole('dialog')).toContainText('Must be a valid URL');
});

test('edits a bookmark and can move it to another card', async ({ page }) => {
	await card(page, 'General').getByRole('listitem', { name: 'google' }).click();
	await page.getByLabel('Name', { exact: true }).fill('search');
	await page.getByRole('dialog').getByLabel('Card').click();
	await page.getByRole('option', { name: 'Tech' }).click();
	await page.getByRole('button', { name: 'Apply' }).click();

	await expect(card(page, 'Tech').getByRole('listitem', { name: 'search' })).toBeVisible();
	await expect(card(page, 'General').getByRole('listitem', { name: 'search' })).toHaveCount(0);
});

test('cancel brings back deleted bookmarks, after asking', async ({ page }) => {
	await card(page, 'General').getByRole('listitem', { name: 'google' }).click();
	await page.getByRole('button', { name: 'Delete' }).click();
	await page.getByRole('toolbar').getByRole('button', { name: 'Cancel' }).click();
	await page.getByRole('button', { name: 'Discard' }).click();
	await expect(page.getByRole('link', { name: 'google', exact: true })).toBeVisible();
});

test('deletes a bookmark dragged out of the lists', async ({ page }) => {
	const items = card(page, 'General').getByRole('listitem');
	await drag(page, items.first(), page.getByRole('heading', { level: 1 }));
	// The drop is applied after the library's animation, which also clears the hint.
	await expect(page.getByText('Release to delete')).toHaveCount(0);
	await expect(items).toHaveCount(4);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await finishEditing(page);
	await expect(page.getByRole('link', { name: 'google', exact: true })).toHaveCount(0);
});

test('deletes the focused bookmark with the Delete key', async ({ page }) => {
	const items = card(page, 'General').getByRole('listitem');
	await items.first().focus();
	await page.keyboard.press('Delete');
	await expect(items).toHaveCount(4);
});

test('opens the editor for a bookmark from the keyboard', async ({ page }) => {
	await page.getByRole('button', { name: 'Edit google' }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Edit bookmark' })).toBeVisible();
});

test('Escape leaves edit mode', async ({ page }) => {
	await page.keyboard.press('Escape');
	await expect(page.getByRole('toolbar')).toHaveCount(0);
});

test('reorders bookmarks by dragging', async ({ page }) => {
	const items = card(page, 'General').getByRole('listitem');
	await drag(page, items.nth(0), items.nth(2));
	await expect(items.first()).toContainText('drive');
	await expect(page.getByRole('dialog')).toHaveCount(0); // a drag is not a click
	await finishEditing(page);
	await expect(page.getByRole('link').first()).toHaveText('drive');
});

test('drags a bookmark to another card', async ({ page }) => {
	const google = card(page, 'General').getByRole('listitem', { name: 'google' });
	await drag(page, google, card(page, 'Tech').getByRole('listitem', { name: 'codepen' }));
	await expect(card(page, 'Tech').getByRole('listitem', { name: 'google' })).toBeVisible();
	await expect(card(page, 'General').getByRole('listitem')).toHaveCount(4);
});

test('reorders bookmarks with the keyboard', async ({ page }) => {
	const items = card(page, 'General').getByRole('listitem');
	await items.first().focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Enter');
	await expect(items.first()).toContainText('drive');
});

test('renames and reorders cards', async ({ page }) => {
	await page.getByLabel('Card name').first().fill('Home');
	await page.getByRole('button', { name: 'Move Home right' }).click();
	await finishEditing(page);

	await page.reload();
	await startEditing(page);
	await expect(page.getByLabel('Card name').nth(1)).toHaveValue('Home');
});

test('does not save while a name is empty', async ({ page }) => {
	await page.getByLabel('Your name').fill('');
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('toolbar').getByRole('alert')).toHaveText('Username is required');
});

test('works on a phone-sized screen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await page.getByRole('button', { name: 'Tech', exact: true }).click();
	await addBookmark(page, 'Tech', 'svelte.dev');
	await finishEditing(page);
	await page.getByRole('button', { name: 'Tech', exact: true }).click();
	await expect(page.getByRole('link', { name: 'svelte' })).toBeVisible();
});

test('keeps the board where it was, with the toolbar in place of search', async ({ page }) => {
	const bar = (await page.getByRole('toolbar').boundingBox())!;
	const heading = (await page.getByLabel('Card name').first().boundingBox())!;
	await page.getByRole('toolbar').getByRole('button', { name: 'Cancel' }).click();

	const search = (await page.getByRole('search').boundingBox())!;
	const title = (await page.getByRole('heading', { name: 'General' }).boundingBox())!;
	expect(bar).toEqual(search);
	expect(Math.abs(heading.y + heading.height / 2 - (title.y + title.height / 2))).toBeLessThan(3);
});
