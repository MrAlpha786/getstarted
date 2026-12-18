import { test as base, expect, type Page } from '@playwright/test';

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

export async function openSettings(page: Page) {
	await page.getByLabel('Open Settings').click();
	await expect(page.getByRole('dialog')).toBeVisible();
	// Wait for the slide-in animation so that element positions are final.
	await page
		.getByRole('dialog')
		.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

export async function saveSettings(page: Page) {
	await page.getByRole('button', { name: 'Save Changes' }).click();
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
}
