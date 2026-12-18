import { readFile } from 'node:fs/promises';
import { expect, openSettings, saveSettings, test } from './fixtures';
import saved from '../fixtures/settings-v0.3.0.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('shows the greeting, search box and all four bookmark groups', async ({ page }) => {
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Faizan');
	await expect(page.locator('#search-bar-input')).toBeFocused();
	for (const name of ['google', 'github', 'notion', 'youtube']) {
		await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
	}
});

test('switches bookmark groups on a phone-sized screen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await expect(page.getByRole('link', { name: 'github' })).toBeHidden();
	await page.getByRole('button', { name: 'Tech', exact: true }).click();
	await expect(page.getByRole('link', { name: 'github' })).toBeVisible();
});

test('toggles the theme and remembers it', async ({ page }) => {
	const html = page.locator('html');
	await expect(html).toHaveAttribute('data-theme', 'light');
	await page.getByLabel('Theme Toggle').click();
	await expect(html).toHaveAttribute('data-theme', 'dark');
	await page.reload();
	await expect(html).toHaveAttribute('data-theme', 'dark');

	await openSettings(page);
	await page.getByLabel('Select Light Theme').click();
	await expect(html).toHaveAttribute('data-theme', 'light');
});

test('searches with the configured engine on a normal web page', async ({ page }) => {
	await page.locator('#search-bar-input').fill('hello world');
	await page.locator('#search-bar-input').press('Enter');
	await expect(page).toHaveURL('https://www.google.com/search?q=hello%20world');
});

test('saves a username and a new bookmark', async ({ page }) => {
	await openSettings(page);
	await page.locator('#username').fill('Ada');
	await page.getByRole('button', { name: 'Add Bookmark' }).click();
	// Hidden tabs stay in the DOM, so pick the last visible field.
	await page.locator('input[name="bookmark-label"]:visible').last().fill('example');
	await page.locator('input[name="bookmark-url"]:visible').last().fill('https://example.com');
	await saveSettings(page);

	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');
	await expect(page.getByRole('link', { name: 'example' })).toHaveAttribute(
		'href',
		'https://example.com'
	);
});

test('shows validation errors instead of saving', async ({ page }) => {
	await openSettings(page);
	await page.locator('#username').fill('');
	await page.locator('input[name="bookmark-url"]').first().fill('nonsense');
	await page.getByRole('button', { name: 'Save Changes' }).click();
	await expect(page.getByText('Username is required')).toBeVisible();
	await expect(page.getByText('Must be a valid URL')).toBeVisible();
});

test('asks before closing with unsaved changes, and can discard them', async ({ page }) => {
	await openSettings(page);
	await page.locator('#username').fill('Unsaved');
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Discard' }).click();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Faizan');
});

test('reorders bookmarks by dragging', async ({ page }) => {
	await openSettings(page);
	const labels = page.locator('input[name="bookmark-label"]');
	const from = (await page.getByLabel('drag-handle for google').boundingBox())!;
	const to = (await page.getByLabel('drag-handle for maps').boundingBox())!;
	await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
	await page.mouse.down();
	// svelte-dnd-action polls the pointer position, so the drag has to move at a human pace.
	for (let step = 1; step <= 20; step++) {
		await page.mouse.move(from.x + 16, from.y + ((to.y - from.y + 30) * step) / 20);
		await page.waitForTimeout(50);
	}
	await page.mouse.up();
	await expect(labels.first()).toHaveValue('drive');
});

test('exports settings and imports them again', async ({ page }) => {
	await openSettings(page);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export Settings' }).click();
	const file = JSON.parse(await readFile(await (await download).path(), 'utf8'));
	expect(file.config.cards).toHaveLength(4);

	file.config.userName = 'Imported';
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(file))
	});
	await expect(page.getByText('Settings imported successfully')).toBeVisible();
	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Imported');
});

test('shows the About tab', async ({ page }) => {
	await openSettings(page);
	await page.getByRole('tab', { name: 'About' }).click();
	await expect(page.getByRole('heading', { name: 'About GetStarted' })).toBeVisible();
	await page.getByRole('button', { name: 'MIT License' }).click();
	await expect(page.getByText('Permission is hereby granted')).toBeVisible();
});

test('shows settings and theme saved by v0.3.0', async ({ page }) => {
	await page.evaluate((config) => {
		localStorage.setItem('userConfig', JSON.stringify(config));
		localStorage.setItem('userTheme', JSON.stringify('dark'));
	}, saved);
	await page.reload();

	await expect(page.getByLabel('Theme Toggle')).toHaveText('Returning User');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.locator('#search-bar-input')).toHaveAttribute(
		'placeholder',
		'Search DuckDuckGo...'
	);
	await expect(page.getByRole('link', { name: 'my own link' })).toBeVisible();
});

test('does not change the page until settings are saved', async ({ page }) => {
	await openSettings(page);
	await page.locator('#username').fill('Draft');
	await expect(page.locator('h1 button')).toHaveText('Faizan');
});
