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

const applet = (page: Page) => page.locator('[data-applet=clock]');
const others = (page: Page) =>
	page.getByRole('list', { name: 'Other clocks' }).getByRole('listitem');

async function addZone(page: Page, query: string, name: string) {
	await applet(page).getByRole('textbox', { name: 'Find a time zone' }).fill(query);
	await applet(page)
		.getByRole('list', { name: 'Time zones' })
		.getByRole('button', { name })
		.click();
}

test('a click on the clock opens its applet, where world clocks are added, ordered and removed', async ({
	page
}) => {
	await expect(others(page)).toHaveCount(0);
	await page.locator('[data-widget="clock"]').click({ position: { x: 20, y: 20 } });
	await expect(applet(page)).toBeVisible();

	await addZone(page, 'tokyo', 'Tokyo');
	await addZone(page, 'paris', 'Paris');
	await addZone(page, 'new york', 'New York');
	const rows = applet(page).getByRole('list', { name: 'Clocks' }).getByRole('listitem');
	await expect(rows).toHaveCount(4);
	await expect(rows.nth(1)).toContainText('Tokyo');
	// One clock on the page to start with, until the setting says more.
	await page.keyboard.press('Escape');
	await expect(others(page)).toHaveCount(0);

	await openWidgetSettings(page, 'Clock');
	await page
		.getByRole('group', { name: 'Clocks on the page' })
		.getByRole('radio', { name: '3' })
		.click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	// Your own and two world clocks, in the order they were added.
	await expect(others(page)).toHaveText([/Tokyo/, /Paris/]);

	await page.getByRole('button', { name: 'Open clocks' }).click();
	await applet(page).getByRole('button', { name: 'Move Paris up' }).click();
	await expect(rows.nth(1)).toContainText('Paris');
	await expect(applet(page).getByRole('button', { name: 'Move Paris up' })).toBeDisabled();
	await applet(page).getByRole('button', { name: 'Remove Paris' }).click();
	await expect(rows).toHaveCount(3);
	// Only the first two world clocks are on the page.
	await expect(rows.filter({ hasText: 'On the page' })).toHaveCount(3);
	await page.keyboard.press('Escape');
	await expect(others(page)).toHaveText([/Tokyo/, /New York/]);

	await page.reload();
	await expect(others(page)).toHaveText([/Tokyo/, /New York/]);
});

test('the page never shows more than three clocks, whatever the settings hold', async ({
	page
}) => {
	await page.locator('[data-widget="clock"]').click({ position: { x: 20, y: 20 } });
	for (const [query, name] of [
		['tokyo', 'Tokyo'],
		['paris', 'Paris'],
		['lagos', 'Lagos'],
		['sydney', 'Sydney']
	] as const) {
		await addZone(page, query, name);
	}
	await page.keyboard.press('Escape');
	await openWidgetSettings(page, 'Clock');
	await expect(
		page.getByRole('group', { name: 'Clocks on the page' }).getByRole('radio')
	).toHaveCount(3);
	await page
		.getByRole('group', { name: 'Clocks on the page' })
		.getByRole('radio', { name: '3' })
		.click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	await expect(others(page)).toHaveCount(2);
});

test('a click on a button or a field in a widget does not open its applet', async ({ page }) => {
	await page.evaluate(() =>
		localStorage.setItem(
			'productivityNotes',
			JSON.stringify([{ id: 'a', kind: 'text', title: 'Note', updated: 1 }])
		)
	);
	await page.reload();
	// The search box is not an applet's; the new-note button acts by itself and opens the app on a new note.
	await page.locator('#search-bar-input').click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await page.getByRole('heading', { name: 'Notes' }).click();
	await expect(page.getByRole('dialog', { name: 'Productivity' })).toBeVisible();
	await page.keyboard.press('Escape');
	// Selecting text, by dragging across it, does not open it.
	const title = (await page.getByRole('heading', { name: 'Notes' }).boundingBox())!;
	await page.mouse.move(title.x + 1, title.y + title.height / 2);
	await page.mouse.down();
	await page.mouse.move(title.x + title.width - 1, title.y + title.height / 2, { steps: 5 });
	await page.mouse.up();
	expect(await page.evaluate(() => window.getSelection()?.toString())).toContain('Notes');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});
