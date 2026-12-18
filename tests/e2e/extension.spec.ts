/* eslint-disable no-empty-pattern -- Playwright requires a destructured first argument. */
import path from 'node:path';
import { chromium, expect, test } from '@playwright/test';
import { answerIcon, openSettings, siteIcons, watchErrors, openWidgetSettings } from './fixtures';
import saved from '../fixtures/settings-v0.3.0.json' with { type: 'json' };

test('the Chrome extension keeps v0.3.0 data and uses the browser search', async ({}, testInfo) => {
	const extension = path.resolve('.output/chrome-mv3');
	const context = await chromium.launchPersistentContext(testInfo.outputPath('profile'), {
		channel: 'chromium',
		args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
	});
	try {
		await context.route(siteIcons, answerIcon);
		const page = await context.newPage();
		const errors: string[] = [];
		watchErrors(page, errors);
		await page.goto('chrome://newtab/');

		await page.evaluate((userConfig) => chrome.storage.sync.set({ userConfig }), saved);
		await page.reload();
		await expect(page.getByLabel('Theme Toggle')).toHaveText('Returning User');
		await expect(page.getByRole('link', { name: 'my own link' })).toBeVisible();

		// Searching must go through the browser's default search, not a URL of our choosing.
		await expect(page.locator('#search-bar-input')).toHaveAttribute('placeholder', 'Search ...');
		await page.evaluate(() => {
			const api = (globalThis as { browser?: typeof chrome }).browser ?? chrome;
			api.search.query = (async (q: object) => {
				document.title = JSON.stringify(q);
			}) as typeof chrome.search.query;
		});
		await page.locator('#search-bar-input').fill('hello');
		await page.locator('#search-bar-input').press('Enter');
		await expect(page).toHaveTitle('{"text":"hello"}');

		// Icons: Chrome's own cache for a visited page, the site itself for one it does not know.
		await expect(page.getByRole('link', { name: 'my own link' }).locator('img')).toHaveAttribute(
			'src',
			/^https?:/
		);
		const visited = await context.newPage();
		await visited.goto('http://localhost:4173/');
		await visited.waitForLoadState('networkidle');
		await visited.close();
		const [first, ...rest] = saved.cards;
		const local = { id: 'local', label: 'visited', url: 'http://localhost:4173/' };
		await page.evaluate((userConfig) => chrome.storage.sync.set({ userConfig }), {
			...saved,
			cards: [{ ...first!, bookmarks: [local, ...first!.bookmarks] }, ...rest]
		});
		await expect(async () => {
			await page.reload();
			await expect(page.getByRole('link', { name: 'visited' }).locator('img')).toHaveAttribute(
				'src',
				/^data:image\/png/,
				{ timeout: 1000 }
			);
		}).toPass();

		// The picture itself is kept, in the extension's storage.
		const { siteIcons: icons } = await page.evaluate(() => chrome.storage.local.get('siteIcons'));
		expect(JSON.stringify(icons)).toContain('data:image/png');
		expect(await page.evaluate(() => localStorage.getItem('siteIcons'))).toBeNull();

		await openSettings(page);
		await expect(page.locator('#search-engine')).toHaveCount(0);
		await page.keyboard.press('Escape');

		await openWidgetSettings(page, 'Greeting');
		await page.getByLabel('Your name').fill('Ada');
		await page.getByLabel('Your name').press('Tab');
		await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');
		const stored = await page.evaluate(() => chrome.storage.sync.get('userConfig'));
		expect(stored.userConfig).toMatchObject({
			widgets: { greeting: { config: { name: 'Ada' } } }
		});

		expect(errors).toEqual([]);
	} finally {
		await context.close();
	}
});
