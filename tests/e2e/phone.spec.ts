import type { Locator, Page } from '@playwright/test';
import { expect, openSettings, startEditing, test } from './fixtures';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 640 } });

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

const rows = (page: Page) =>
	page.getByRole('list', { name: 'General bookmarks' }).getByRole('listitem');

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
	await startEditing(page);
	await swipe(page, await centre(rows(page).nth(0)), await centre(rows(page).nth(2)), 400);
	await expect(rows(page).first()).toContainText('drive');
});

test('holding and dragging a bookmark out deletes it', async ({ page }) => {
	await startEditing(page);
	const outside = await centre(page.getByRole('heading', { level: 1 }));
	await swipe(page, await centre(rows(page).nth(0)), outside, 400);
	await expect(rows(page)).toHaveCount(4);
});

test('a quick swipe over a bookmark does not drag or scroll', async ({ page }) => {
	await startEditing(page);
	const from = await centre(rows(page).nth(2));
	await swipe(page, from, { x: from.x, y: from.y - 200 });
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
	await expect(rows(page).first()).toContainText('google');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('long names stay inside the screen', async ({ page }) => {
	await startEditing(page);
	await page.getByLabel('Your name').fill('Bartholomew-Maximilian-Featherstonehaugh');
	await page.getByLabel('Card name').first().fill('Everyday favourites and more');
	await page.getByRole('button', { name: 'Done' }).tap();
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
	const last = (await page.getByRole('region', { name: 'Social' }).boundingBox())!;
	expect(panel.height).toBeGreaterThan(320);
	expect(last.x + last.width).toBeLessThan(panel.x);
});

/** The page itself never scrolls (a card may, inside), and every card ends on screen. */
async function expectFits(page: Page, state: string) {
	const result = await page.evaluate(() => ({
		scrolls: [document.documentElement, document.querySelector('.page')!].some(
			(e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1
		),
		cards: [...document.querySelectorAll('section[aria-label]')]
			.map((e) => e.getBoundingClientRect())
			.filter((box) => box.height > 0)
			.map((box) => ({ height: Math.round(box.height), bottom: box.bottom }))
	}));
	expect.soft(result.scrolls, `${state}: page scrolls`).toBe(false);
	expect.soft(new Set(result.cards.map((c) => c.height)).size, `${state}: card heights`).toBe(1);
	for (const card of result.cards) {
		expect
			.soft(card.bottom, `${state}: card ends on screen`)
			.toBeLessThanOrEqual(page.viewportSize()!.height);
	}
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
		// The same order and spacing everywhere: a fifth of the screen, then the greeting.
		const greeting = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
		expect(Math.abs(greeting.y - height * 0.2)).toBeLessThan(2);
		await openSettings(page);
		await expectFits(page, 'with settings');
		await page.getByRole('button', { name: 'Close settings' }).tap();
		await startEditing(page);
		await expectFits(page, 'editing');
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
		const main = (await page.getByRole('main').boundingBox())!;
		const card = (await page.locator('.board-area > div').boundingBox())!;

		// At least 5% at each side, and open space below the cards.
		expect(main.x).toBeGreaterThanOrEqual(width * 0.05 - 1);
		expect(height - card.y - card.height).toBeGreaterThanOrEqual(32);

		// Lists end on a whole row.
		const cut = await page.evaluate(() =>
			[...document.querySelectorAll('.links')]
				.filter((e) => e.clientHeight > 0)
				.map((e) => e.clientHeight % e.firstElementChild!.getBoundingClientRect().height)
				.filter((rest) => rest > 1)
		);
		expect(cut).toEqual([]);
	});
}

test('the card keeps its height when switching tabs on a phone', async ({ page }) => {
	const board = page.getByRole('region', { name: 'General' });
	const height = (await board.boundingBox())!.height;
	await page.getByRole('button', { name: 'Social', exact: true }).tap();
	const social = page.getByRole('region', { name: 'Social' });
	expect((await social.boundingBox())!.height).toBe(height);
});
