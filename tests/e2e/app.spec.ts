import { readFile } from 'node:fs/promises';
import { expect, openSettings, test } from './fixtures';
import saved from '../fixtures/settings-v0.3.0.json' with { type: 'json' };

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('shows the greeting, search box and all the bookmarks', async ({ page }) => {
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Faizan');
	await expect(page.locator('#search-bar-input')).toBeFocused();
	for (const name of ['google', 'github', 'notion', 'youtube']) {
		await expect(page.getByRole('link', { name, exact: true })).toBeAttached();
	}
});

test('toggles the theme and remembers it', async ({ page }) => {
	const html = page.locator('html');
	await expect(html).toHaveAttribute('data-theme', 'light');
	await page.getByLabel('Theme Toggle').click();
	await expect(html).toHaveAttribute('data-theme', 'dark');
	await page.reload();
	await expect(html).toHaveAttribute('data-theme', 'dark');

	await openSettings(page);
	await page.getByRole('radio', { name: 'Light' }).click();
	await expect(html).toHaveAttribute('data-theme', 'light');
});

test('searches with the configured engine on a normal web page', async ({ page }) => {
	await page.locator('#search-bar-input').fill('hello world');
	await page.locator('#search-bar-input').press('Enter');
	await expect(page).toHaveURL('https://www.google.com/search?q=hello%20world');
});

test('exports settings and imports them again', async ({ page }) => {
	await openSettings(page, 'Backup');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export' }).click();
	const file = JSON.parse(await readFile(await (await download).path(), 'utf8'));
	expect(file.config.widgets.bookmarks.config.cards).toHaveLength(4);

	file.config.widgets.greeting.config.name = 'Imported';
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(file))
	});
	await expect(page.getByRole('status')).toContainText('Settings imported');
	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Imported');
});

test('shows the About tab', async ({ page }) => {
	await openSettings(page, 'About');
	await expect(page.getByRole('heading', { name: 'GetStarted' })).toBeVisible();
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

test('rejects a broken settings file and keeps the current settings', async ({ page }) => {
	await openSettings(page, 'Backup');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'broken.json',
		mimeType: 'application/json',
		buffer: Buffer.from('{"config":{}}')
	});
	await expect(page.getByRole('status')).toHaveText('Invalid settings file.');
	await expect(page.locator('h1 button')).toHaveText('Faizan');
});

test('opens settings stored by the first releases, and imports their files', async ({ page }) => {
	// The first releases stored neither `version` nor `migrationId`.
	const old = { ...structuredClone(saved), version: undefined, migrationId: undefined };
	// Two bookmarks with one id used to be enough to break the page.
	old.cards[0]!.bookmarks[1]!.id = old.cards[0]!.bookmarks[0]!.id;
	await page.evaluate((config) => localStorage.setItem('userConfig', JSON.stringify(config)), old);
	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Returning User');
	await expect(page.getByRole('link', { name: 'drive', exact: true })).toBeVisible();

	await openSettings(page, 'Backup');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'old.json',
		mimeType: 'application/json',
		buffer: Buffer.from(
			JSON.stringify({ userName: 'Ada', cards: [{ bookmarks: [{ url: 'svelte.dev' }, {}] }] })
		)
	});
	await expect(page.getByRole('status')).toContainText('Skipped 1 bookmark');
	await expect(page.getByRole('link', { name: 'svelte' })).toBeVisible();
});

test('carries the light or dark choice in the exported file', async ({ page }) => {
	const html = page.locator('html');
	await page.getByLabel('Theme Toggle').click();
	await expect(html).toHaveAttribute('data-theme', 'dark');

	await openSettings(page, 'Backup');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export' }).click();
	const path = await (await download).path();

	await page.getByLabel('Theme Toggle').click();
	await expect(html).toHaveAttribute('data-theme', 'light');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: await readFile(path)
	});
	await expect(html).toHaveAttribute('data-theme', 'dark');
});
