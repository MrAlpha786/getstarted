import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/** Fails a test on any console error or uncaught exception. */
export function watchErrors(page: Page, errors: string[]) {
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(e.message));
}

export const test = base.extend<{ errorCheck: void }>({
	errorCheck: [
		async ({ page }, use) => {
			const errors: string[] = [];
			watchErrors(page, errors);
			// Searches must not reach real search engines.
			await page.route(/google\.com\/search|duckduckgo\.com/, (r) => r.fulfill({ body: 'stub' }));
			await use();
			expect(errors).toEqual([]);
		},
		{ auto: true }
	]
});

async function animationsFinished(page: Page) {
	await page.evaluate(() =>
		Promise.all(
			document
				.getAnimations()
				.filter((a) => a.effect?.getTiming().iterations !== Infinity)
				.map((a) => a.finished.catch(() => {}))
		)
	);
}

export async function openSettings(page: Page, section = 'Theme') {
	await page.getByRole('button', { name: 'Menu' }).click();
	await page.getByRole('menuitem', { name: 'Settings' }).click();
	await page.getByRole('tab', { name: section }).click();
	await animationsFinished(page);
}

export async function startEditing(page: Page) {
	await page.getByRole('button', { name: 'Menu' }).click();
	await page.getByRole('menuitem', { name: 'Edit mode' }).click();
	await expect(page.getByRole('toolbar', { name: 'Editing' })).toBeVisible();
}

export async function finishEditing(page: Page) {
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('toolbar')).toHaveCount(0);
}

export async function addBookmark(page: Page, card: string, url: string, name = '') {
	await page.getByRole('button', { name: `Add bookmark to ${card}` }).click();
	await page.getByLabel('Address').fill(url);
	await page.getByLabel('Name', { exact: true }).fill(name);
	await page.getByRole('button', { name: 'Add', exact: true }).click();
}

/** svelte-dnd-action polls the pointer position, so a drag has to move at a human pace. */
export async function drag(page: Page, from: Locator, to: Locator) {
	const start = (await from.boundingBox())!;
	const end = (await to.boundingBox())!;
	const x = start.x + 20;
	const y = start.y + start.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	for (let step = 1; step <= 20; step++) {
		await page.mouse.move(
			x + ((end.x + 20 - x) * step) / 20,
			y + ((end.y + end.height / 2 - y) * step) / 20
		);
		await page.waitForTimeout(40);
	}
	await page.mouse.up();
}
