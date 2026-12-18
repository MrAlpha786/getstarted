import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const box = (page: Page) => page.getByRole('search');

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('has a white search box without a border or shadow by default', async ({ page }) => {
	await expect(box(page)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
	await expect(box(page)).toHaveCSS('box-shadow', 'none');
	await expect(box(page)).toHaveCSS('border-top-width', '0px');
});

test('applies a built-in scheme and remembers it', async ({ page }) => {
	await openSettings(page);
	await page.getByRole('radio', { name: 'Nord' }).click();
	await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(236, 239, 244)');
	await page.reload();
	await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(236, 239, 244)');
});

test('builds a custom scheme color by color, for light and dark', async ({ page }) => {
	await openSettings(page);
	await page.getByRole('radio', { name: 'Custom' }).click();
	await page.getByLabel('Boxes').fill('#ffeedd');
	await expect(box(page)).toHaveCSS('background-color', 'rgb(255, 238, 221)');

	await page.getByRole('radio', { name: 'Dark' }).click();
	await page.getByLabel('Boxes').fill('#102030');
	await expect(box(page)).toHaveCSS('background-color', 'rgb(16, 32, 48)');

	await page.reload();
	await expect(box(page)).toHaveCSS('background-color', 'rgb(16, 32, 48)');
	await openSettings(page);
	await page.getByRole('radio', { name: 'Light' }).click();
	await expect(box(page)).toHaveCSS('background-color', 'rgb(255, 238, 221)');
});

for (const [device, width] of [
	['desktop', 1100],
	['phone', 390]
] as const) {
	test(`the settings bar leaves the page uncovered (${device})`, async ({ page }) => {
		await page.setViewportSize({ width, height: 750 });
		await openSettings(page);
		const panel = (await page.getByRole('complementary', { name: 'Settings' }).boundingBox())!;
		const search = (await page.getByRole('search').boundingBox())!;
		if (device === 'desktop') {
			const last = (await page.locator('.pager').boundingBox())!;
			expect(last.x + last.width).toBeLessThan(panel.x);
		} else {
			expect(search.y + search.height).toBeLessThan(panel.y);
		}

		await page.keyboard.press('Escape');
		await expect(page.getByRole('complementary')).toHaveCount(0);
		await expect(page.locator('#search-bar-input')).toBeFocused();
	});
}
