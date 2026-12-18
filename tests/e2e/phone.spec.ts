import type { Locator, Page } from '@playwright/test';
import { expect, openSettings, test, openWidgetSettings } from './fixtures';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 640 } });

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

const icons = (page: Page) => page.locator('a.tile-link');

async function centre(locator: Locator) {
	const box = (await locator.boundingBox())!;
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A real finger: press, optionally hold, move, lift. */
async function swipe(
	page: Page,
	from: { x: number; y: number },
	to: { x: number; y: number },
	hold = 0
) {
	const cdp = await page.context().newCDPSession(page);
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: (typeof from)[]) =>
		cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
	await send('touchStart', [from]);
	await page.waitForTimeout(hold);
	for (let step = 1; step <= 20; step++) {
		await send('touchMove', [
			{ x: from.x + ((to.x - from.x) * step) / 20, y: from.y + ((to.y - from.y) * step) / 20 }
		]);
		await page.waitForTimeout(40);
	}
	await send('touchEnd', []);
}

test('holding and dragging a bookmark reorders it', async ({ page }) => {
	await swipe(page, await centre(icons(page).nth(0)), await centre(icons(page).nth(2)), 500);
	await expect(icons(page).first()).toHaveText('drive');
});

test('holding and dragging a bookmark to the bottom deletes it', async ({ page }) => {
	await swipe(page, await centre(icons(page).first()), { x: 180, y: 610 }, 500);
	await expect(page.getByRole('link', { name: 'google', exact: true })).toHaveCount(0);
});

test('a quick swipe over a bookmark does not drag or scroll the page', async ({ page }) => {
	const from = await centre(icons(page).nth(2));
	await swipe(page, from, { x: from.x, y: from.y - 200 });
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
	await expect(icons(page).first()).toHaveText('google');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('holding a bookmark and letting go edits it', async ({ page }) => {
	const at = await centre(icons(page).first());
	await swipe(page, at, at, 500);
	await expect(page.getByRole('dialog', { name: 'Edit bookmark' })).toBeVisible();
	await expect(page.getByLabel('Name', { exact: true })).toHaveValue('google');
});

test('a swipe over the icons turns the page', async ({ page }) => {
	const from = await centre(icons(page).nth(3));
	await swipe(page, from, { x: from.x - 200, y: from.y });
	await expect(page.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
		'aria-current',
		'true'
	);
	await expect(page).toHaveURL('/');
});

test('long names stay inside the screen', async ({ page }) => {
	await openWidgetSettings(page, 'Greeting');
	await page.getByLabel('Your name').fill('Bartholomew-Maximilian-Featherstonehaugh');
	await page.getByLabel('Your name').press('Tab');
	await page.getByRole('button', { name: 'Close settings' }).tap();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('the settings sheet keeps one height on every tab', async ({ page }) => {
	await openSettings(page);
	const panel = page.getByRole('complementary', { name: 'Settings' });
	const height = (await panel.boundingBox())!.height;
	for (const name of ['General', 'Backup', 'About', 'Theme']) {
		await page.getByRole('tab', { name }).tap();
		expect((await panel.boundingBox())!.height).toBe(height);
	}
});

test('the settings sit at the side with the phone held sideways', async ({ page }) => {
	await page.setViewportSize({ width: 740, height: 360 });
	await openSettings(page);
	const panel = (await page.getByRole('complementary').boundingBox())!;
	const last = (await page.locator('.pager').boundingBox())!;
	expect(panel.height).toBeGreaterThan(320);
	expect(last.x + last.width).toBeLessThan(panel.x);
});

/** The page itself never scrolls (the grid may, inside), and the grid ends on screen. */
async function expectFits(page: Page, state: string) {
	// The rows are counted again a frame or two after the screen changes size.
	await page.waitForTimeout(100);
	const result = await page.evaluate(() => ({
		scrolls: [document.documentElement, document.querySelector('.page')!].some(
			(e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1
		),
		bottom: document.querySelector('.tiles')!.getBoundingClientRect().bottom,
		tile: document.querySelector('.tile')!.getBoundingClientRect().height,
		grid: document.querySelector('.tiles')!.clientHeight
	}));
	expect.soft(result.scrolls, `${state}: page scrolls`).toBe(false);
	expect
		.soft(result.bottom, `${state}: grid ends on screen`)
		.toBeLessThanOrEqual(page.viewportSize()!.height);
	// At least one whole row of icons shows.
	expect.soft(result.grid, `${state}: room for icons`).toBeGreaterThanOrEqual(result.tile - 1);
}

for (const [width, height] of [
	[320, 568],
	[360, 640],
	[390, 844],
	[568, 320],
	[667, 375],
	[740, 360],
	[932, 430],
	[768, 1024],
	[1280, 600],
	[1440, 900]
] as const) {
	test(`everything fits at ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await expectFits(page, 'home');
		// The same order and spacing everywhere: a fifth of the way down the grid, then the greeting.
		const greeting = (await page.locator('[data-widget="greeting"]').boundingBox())!;
		expect(Math.abs(greeting.y - (16 + (height - 32) * 0.2))).toBeLessThan(2);
		await openSettings(page);
		await expectFits(page, 'with settings');
	});
}

for (const [width, height] of [
	[360, 640],
	[412, 915],
	[740, 360],
	[923, 410],
	[1280, 720]
] as const) {
	test(`leaves room around the page at ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		// Loaded at this size, as some widgets have no room on a small screen.
		await page.reload();
		await expect(page.locator('[data-widget="bookmarks"] .tile').first()).toBeVisible();
		// Every widget keeps clear of the screen's edges.
		for (const widget of await page.locator('[data-widget]').all()) {
			const box = (await widget.boundingBox())!;
			expect(box.x).toBeGreaterThanOrEqual(15);
			expect(box.x + box.width).toBeLessThanOrEqual(width - 15);
			expect(box.y + box.height).toBeLessThanOrEqual(height - 15);
		}
	});
}

for (const [width, height] of [
	[360, 640],
	[740, 360]
] as const) {
	test(`has the cog in the bottom corner at ${width}x${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		const menu = (await page.getByRole('button', { name: 'Settings', exact: true }).boundingBox())!;
		expect(width - (menu.x + menu.width)).toBeLessThanOrEqual(24);
		expect(height - (menu.y + menu.height)).toBeLessThanOrEqual(24);
	});
}
