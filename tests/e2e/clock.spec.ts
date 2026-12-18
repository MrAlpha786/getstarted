import type { Page } from '@playwright/test';
import { expect, openWidgetSettings, test } from './fixtures';

const clock = (page: Page) => page.locator('[data-widget="clock"] [data-face]');
const pick = (page: Page, group: string, name: string) =>
	page.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click();

test.beforeEach(async ({ page }) => {
	await page.clock.install({ time: new Date(2026, 0, 5, 14, 8, 30) });
	await page.goto('/');
});

test('shows the time and date, and moves on with the minute', async ({ page }) => {
	await expect(clock(page)).toContainText('Monday');
	await expect(clock(page)).toContainText(/(14|2):08/);
	await page.clock.runFor(40_000);
	await expect(clock(page)).toContainText(/(14|2):09/);
});

test('changes style, font and hours, and remembers them', async ({ page }) => {
	await openWidgetSettings(page, 'Clock');
	await pick(page, 'Clock style', 'Words');
	await expect(clock(page)).toContainText('eight minutes past two');
	await pick(page, 'Font', 'Serif');
	await pick(page, 'Clock style', 'Digital');
	await page.getByRole('radio', { name: '12 h' }).click();
	await page.getByRole('switch', { name: 'Seconds' }).click();
	await page.reload();
	await expect(clock(page)).toContainText(/2:08:\d\d\s*PM/);
	await expect(clock(page)).toHaveCSS('font-family', /Playfair Display/);
});

test('fits its box in every style and font', async ({ page }) => {
	await openWidgetSettings(page, 'Clock');
	await page.getByRole('switch', { name: 'Seconds' }).click();
	await page.getByRole('radio', { name: '12 h' }).click();
	for (const font of ['Sans', 'Tall', 'Serif', 'Mono', 'Tech', 'Script']) {
		await pick(page, 'Font', font);
		for (const style of ['Digital', 'Stacked', 'Flip', 'Analog', 'Words']) {
			await pick(page, 'Clock style', style);
			await page.evaluate(() => document.fonts.ready);
			const spill = await clock(page).evaluate((face) => {
				const box = face.getBoundingClientRect();
				return Math.max(
					...[...face.children].map((child) => {
						const c = child.getBoundingClientRect();
						return Math.max(
							box.left - c.left,
							c.right - box.right,
							box.top - c.top,
							c.bottom - box.bottom
						);
					})
				);
			});
			expect(spill, `${style} in ${font}`).toBeLessThanOrEqual(1);
		}
	}
});
