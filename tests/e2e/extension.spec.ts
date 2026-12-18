/* eslint-disable no-empty-pattern -- Playwright requires a destructured first argument. */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect, test } from '@playwright/test';
import { openSettings, saveSettings, watchErrors } from './fixtures';

test('works when loaded as an unpacked Chrome extension', async ({}, testInfo) => {
	// Work on a copy so that writing the manifest does not touch dist/.
	const root = testInfo.outputPath('extension');
	cpSync('dist', path.join(root, 'dist'), { recursive: true });
	execSync(`pnpm exec tsx ${path.resolve('scripts/manifest.ts')} chrome`, { cwd: root });
	const extension = path.join(root, 'dist');

	const context = await chromium.launchPersistentContext(testInfo.outputPath('profile'), {
		channel: 'chromium',
		args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
	});
	try {
		const page = await context.newPage();
		const errors: string[] = [];
		watchErrors(page, errors);
		await page.goto('chrome://newtab/');

		// The real extension APIs are present, so the extension code paths are in use.
		expect(await page.evaluate(() => typeof chrome.search?.query)).toBe('function');
		await expect(page.locator('#search-bar-input')).toHaveAttribute('placeholder', 'Search ...');

		// Searching must go through the browser's default search, not a URL of our choosing.
		await page.evaluate(() => {
			chrome.search.query = (async (q: object) => {
				document.title = JSON.stringify(q);
			}) as typeof chrome.search.query;
		});
		await page.locator('#search-bar-input').fill('hello');
		await page.locator('#search-bar-input').press('Enter');
		await expect(page).toHaveTitle('{"text":"hello"}');

		await openSettings(page);
		await expect(page.locator('#search-engine')).toHaveCount(0);
		await page.locator('#username-input-form-field').fill('Ada');
		await saveSettings(page);
		const stored = await page.evaluate(() => chrome.storage.sync.get('userConfig'));
		expect(stored.userConfig).toMatchObject({ userName: 'Ada' });
		await page.reload();
		await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');

		expect(errors).toEqual([]);
	} finally {
		await context.close();
	}
});

test('packages a zip with a valid manifest for every browser', async ({}, testInfo) => {
	const root = testInfo.outputPath('package');
	cpSync('dist', path.join(root, 'dist'), { recursive: true });
	const version = JSON.parse(readFileSync('package.json', 'utf8')).version;

	for (const target of ['chrome', 'firefox', 'safari']) {
		execSync(`pnpm exec tsx ${path.resolve('scripts/bundle.ts')} ${target}`, { cwd: root });
		const manifest = JSON.parse(readFileSync(path.join(root, 'dist/manifest.json'), 'utf8'));
		expect(manifest).toMatchObject({ manifest_version: 3, version });
		expect(existsSync(path.join(root, 'dist', manifest.chrome_url_overrides.newtab))).toBe(true);
		const zip = path.join(root, `artifacts/GetStarted-v${version}-${target}.zip`);
		expect(existsSync(zip)).toBe(true);
	}
});
