import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, openSettings, openWidgetSettings, test } from './fixtures';

const layer = (page: Page, kind: string) =>
	page.locator(`[data-background="wallpaper"] [data-layer="${kind}"]`);
const kind = (page: Page, name: string) =>
	page.getByRole('group', { name: 'Kind of wallpaper' }).getByRole('button', { name });
const png = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

async function cornerColor(page: Page) {
	const shot = await page.screenshot({ clip: { x: 4, y: 4, width: 1, height: 1 } });
	return page.evaluate(async (base64) => {
		const image = new Image();
		image.src = `data:image/png;base64,${base64}`;
		await image.decode();
		const context = document.createElement('canvas').getContext('2d')!;
		context.drawImage(image, 0, 0);
		return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
	}, shot.toString('base64'));
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	await openWidgetSettings(page, 'Wallpaper');
});

test('paints a color behind the page, with a shade for each theme', async ({ page }) => {
	await kind(page, 'Color').click();
	await page.getByRole('button', { name: 'Sage' }).click();
	await expect(layer(page, 'color')).toHaveCSS('background-color', 'rgb(220, 230, 215)');
	// Painted on screen: above the page's own color, which would otherwise hide it.
	await expect.poll(() => cornerColor(page)).toEqual([220, 230, 215]);
	await page.getByLabel('Theme Toggle').click();
	await expect(layer(page, 'color')).toHaveCSS('background-color', 'rgb(14, 21, 15)');
});

test('remembers a pattern and its strength', async ({ page }) => {
	await kind(page, 'Pattern').click();
	await page.getByRole('button', { name: 'Waves' }).click();
	await page.getByRole('slider', { name: 'Strength' }).press('End');
	await page.reload();
	await expect(layer(page, 'pattern')).toHaveCSS('opacity', '0.4');
});

test('shows your own picture, and carries it in an export', async ({ page }) => {
	await kind(page, 'Image').click();
	await page
		.locator('input[accept="image/*"]')
		.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png });
	await expect(layer(page, 'image')).toHaveAttribute('src', /^data:image\/jpeg/);
	await page.reload();
	await expect(layer(page, 'image')).toBeVisible();

	await openSettings(page, 'Backup');
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export' }).click();
	const path = await (await download).path();
	expect(JSON.parse(await readFile(path, 'utf8')).files.wallpaper).toMatch(/^data:image/);

	await page.evaluate(() => localStorage.removeItem('wallpaperImage'));
	await page.reload();
	await openSettings(page, 'Backup');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'settings.json',
		mimeType: 'application/json',
		buffer: await readFile(path)
	});
	await expect(layer(page, 'image')).toBeVisible();
});

test('leaves the page as it was when switched off', async ({ page }) => {
	await kind(page, 'Art').click();
	await expect(layer(page, 'art')).toBeVisible();
	await page.getByRole('switch', { name: 'Show Wallpaper' }).click();
	await expect(page.locator('[data-background="wallpaper"]')).toHaveCount(0);
});
