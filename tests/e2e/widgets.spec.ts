import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const widget = (page: Page, id: string) => page.locator(`[data-widget="${id}"]`);
const box = async (page: Page, id: string) => (await widget(page, id).boundingBox())!;
const done = (page: Page) => page.getByRole('button', { name: 'Done' }).click();

async function arrange(page: Page) {
	await expect(widget(page, 'bookmarks')).toBeVisible();
	const before = await box(page, 'bookmarks');
	await openSettings(page, 'General');
	await page.getByRole('button', { name: 'Arrange widgets' }).click();
	await expect(page.getByRole('toolbar', { name: 'Arrange widgets' })).toBeVisible();
	// The page has its full width back once the settings bar is gone.
	await expect.poll(() => box(page, 'bookmarks')).toEqual(before);
}

async function dragBy(page: Page, x: number, y: number, dx: number, dy: number) {
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + dx, y + dy, { steps: 10 });
	await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('shows the dots and handles only while arranging', async ({ page }) => {
	await expect(page.locator('[data-dots]')).toHaveCount(0);
	await arrange(page);
	await expect(page.locator('[data-dots] circle')).toHaveCount(17 * 21);
	// Only the selected widget has handles, so that neighbours' handles never pile up.
	await expect(page.locator('.widget-handle')).toHaveCount(0);
	await page.getByRole('group', { name: /^Search widget/ }).click();
	await expect(page.locator('.widget-handle')).toHaveCount(4);
	await done(page);
	await expect(page.locator('.widget-handle')).toHaveCount(0);
});

test('moves a widget in whole cells, and remembers it', async ({ page }) => {
	await arrange(page);
	const before = await box(page, 'bookmarks');
	await dragBy(page, before.x + 40, before.y + 40, -500, 0);
	await done(page);
	const after = await box(page, 'bookmarks');
	expect(after.x).toBeCloseTo(16, 0);
	await page.reload();
	expect((await box(page, 'bookmarks')).x).toBeCloseTo(16, 0);
});

test('resizes by a handle, up to the largest size', async ({ page }) => {
	await arrange(page);
	const before = await box(page, 'greeting');
	await page.getByRole('group', { name: /^Greeting widget/ }).click();
	const handle = widget(page, 'greeting').locator('[data-side="top"]');
	const at = (await handle.boundingBox())!;
	await dragBy(page, at.x + 16, at.y + 16, 0, -500);
	const after = await box(page, 'greeting');
	// Two rows to start with, four at most.
	expect(after.height).toBeCloseTo(before.height * 2, 0);
});

test('moves others out of the way, and back once a widget has passed', async ({ page }) => {
	await arrange(page);
	const greeting = await box(page, 'greeting');
	const search = await box(page, 'search');
	const x = greeting.x + 40;
	const y = greeting.y + greeting.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	// Onto the search box, which makes way.
	await page.mouse.move(x, y + greeting.height, { steps: 10 });
	await expect.poll(async () => (await box(page, 'greeting')).y).toBeCloseTo(search.y, 0);
	await expect.poll(() => box(page, 'search')).not.toEqual(search);
	// Back again, and so is the search box.
	await page.mouse.move(x, y, { steps: 10 });
	await page.mouse.up();
	await expect.poll(() => box(page, 'greeting')).toEqual(greeting);
	await expect.poll(() => box(page, 'search')).toEqual(search);
});

test('moves and resizes with the keyboard, and Cancel takes it back', async ({ page }) => {
	await arrange(page);
	const before = await box(page, 'bookmarks');
	await page.getByRole('group', { name: /^Bookmarks widget/ }).focus();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Shift+ArrowRight');
	const after = await box(page, 'bookmarks');
	expect(after.y).toBeGreaterThan(before.y);
	expect(after.width).toBeGreaterThan(before.width);
	await page.getByRole('button', { name: 'Cancel' }).click();
	await expect.poll(() => box(page, 'bookmarks')).toEqual(before);
});

test('keeps a separate layout for a tall screen, and Reset restores it', async ({ page }) => {
	await arrange(page);
	await page.getByRole('group', { name: /^Greeting widget/ }).press('ArrowUp');
	await done(page);
	const wide = await box(page, 'greeting');

	await page.setViewportSize({ width: 390, height: 800 });
	await expect
		.poll(async () => (await box(page, 'greeting')).y)
		.toBeCloseTo(16 + (800 - 32) * 0.2, 0);

	await page.setViewportSize({ width: 1280, height: 720 });
	await expect.poll(() => box(page, 'greeting')).toEqual(wide);
	await arrange(page);
	await page.getByRole('button', { name: 'Reset' }).click();
	await done(page);
	await expect
		.poll(async () => (await box(page, 'greeting')).y)
		.toBeCloseTo(16 + (720 - 32) * 0.2, 0);
});

test('switches a widget off and on again, keeping its place', async ({ page }) => {
	const before = await box(page, 'greeting');
	await openSettings(page, 'General');
	const toggle = page.getByRole('switch', { name: 'Show Greeting' });
	// Its track is all there is to see of it.
	await expect(toggle).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await toggle.click();
	await expect(widget(page, 'greeting')).toHaveCount(0);

	await page.reload();
	await expect(widget(page, 'greeting')).toHaveCount(0);
	await openSettings(page, 'General');
	await toggle.click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	await expect.poll(() => box(page, 'greeting')).toEqual(before);
});

test('keeps each widget’s settings on its own page', async ({ page }) => {
	await openSettings(page, 'General');
	await expect(page.getByLabel('Your name')).toHaveCount(0);
	await page.getByRole('button', { name: 'Greeting settings' }).click();
	await expect(page.getByLabel('Your name')).toBeVisible();
	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await expect(page.getByRole('button', { name: 'Greeting settings' })).toBeFocused();
});

test('loads no code for a widget that is switched off', async ({ page }) => {
	const scripts: string[] = [];
	page.on('request', (r) => r.url().endsWith('.js') && scripts.push(r.url()));
	const loaded = (name: string) => scripts.some((url) => url.includes(`/${name}-`));
	await page.reload();
	await expect(page.getByRole('link').first()).toBeVisible();
	expect(loaded('Bookmarks')).toBe(true);
	// Nor is the settings bar loaded before it is opened.
	expect(loaded('SettingsPanel')).toBe(false);

	await openSettings(page, 'General');
	await page.getByRole('switch', { name: 'Show Bookmarks' }).click();
	scripts.length = 0;
	await page.reload();
	await expect(page.locator('#search-bar-input')).toBeFocused();
	expect(loaded('Search')).toBe(true);
	expect(loaded('Bookmarks')).toBe(false);
});

test('shows more rows of icons the taller the bookmarks are', async ({ page }) => {
	const rows = () =>
		page
			.getByRole('list', { name: 'Bookmarks, page 1' })
			.getByRole('listitem')
			.evaluateAll((tiles) => new Set(tiles.map((t) => (t as HTMLElement).offsetTop)).size);
	await expect.poll(rows).toBe(2);
	await arrange(page);
	const bookmarks = page.getByRole('group', { name: /^Bookmarks widget/ });
	for (let i = 0; i < 8; i++) await bookmarks.press('Shift+ArrowDown');
	await done(page);
	await expect.poll(rows).toBeGreaterThan(2);
});

test('undoes a whole drop at a time', async ({ page }) => {
	await arrange(page);
	const undo = page.getByRole('button', { name: 'Undo' });
	await expect(undo).toBeDisabled();
	const start = await box(page, 'bookmarks');
	await dragBy(page, start.x + 40, start.y + 40, -500, 0);
	await expect.poll(async () => (await box(page, 'bookmarks')).x).toBeCloseTo(16, 0);
	const moved = await box(page, 'bookmarks');
	await dragBy(page, moved.x + 40, moved.y + 40, 0, 150);
	await expect.poll(async () => (await box(page, 'bookmarks')).y).toBeGreaterThan(moved.y);

	await undo.click();
	await expect.poll(() => box(page, 'bookmarks')).toEqual(moved);
	await page.keyboard.press('ControlOrMeta+z');
	await expect.poll(() => box(page, 'bookmarks')).toEqual(start);
	await expect(undo).toBeDisabled();

	// Reset can be undone too.
	await dragBy(page, start.x + 40, start.y + 40, -500, 0);
	await expect.poll(() => box(page, 'bookmarks')).toEqual(moved);
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect.poll(() => box(page, 'bookmarks')).toEqual(start);
	await undo.click();
	await expect.poll(() => box(page, 'bookmarks')).toEqual(moved);
});
