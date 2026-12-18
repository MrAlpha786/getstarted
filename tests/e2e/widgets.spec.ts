import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const widget = (page: Page, id: string) => page.locator(`[data-widget="${id}"]`);
const box = async (page: Page, id: string) => (await widget(page, id).boundingBox())!;
const done = (page: Page) => page.getByRole('button', { name: 'Done' }).click();

async function arrange(page: Page) {
	await openSettings(page, 'General');
	await page.getByRole('button', { name: 'Arrange widgets' }).click();
	await expect(page.getByRole('toolbar', { name: 'Arrange widgets' })).toBeVisible();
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

test('does not let widgets cover each other', async ({ page }) => {
	await arrange(page);
	// The greeting sits right on top of the search box.
	const before = await box(page, 'greeting');
	await dragBy(page, before.x + 40, before.y + before.height / 2, 0, before.height / 2);
	expect(await box(page, 'greeting')).toEqual(before);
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
	expect(await box(page, 'bookmarks')).toEqual(before);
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
	expect((await box(page, 'greeting')).y).toBeCloseTo(16 + (720 - 32) * 0.2, 0);
});
