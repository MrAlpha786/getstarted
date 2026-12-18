import { expect, openWidgetSettings, test } from './fixtures';

test.beforeEach(async ({ page }) => {
	// A Monday morning.
	await page.clock.install({ time: new Date(2026, 0, 5, 11, 59, 30) });
	await page.goto('/');
});

test('greets by the time of day, and moves on with it', async ({ page }) => {
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveText(/Good morning,\s+Faizan/);
	await page.clock.runFor(40_000);
	await expect(heading).toHaveText(/Good afternoon,\s+Faizan/);
});

test('shows your own message on its days, and remembers it', async ({ page }) => {
	await openWidgetSettings(page, 'Greeting');
	await page.getByLabel('Message').fill('Back to work, {name}!');
	await page.getByRole('button', { name: 'Monday' }).click();
	await page.getByRole('button', { name: 'Add message' }).click();
	const heading = page.getByRole('heading', { level: 1 });
	await expect(heading).toHaveText(/Back to work,\s+Faizan\s*!/);
	await page.reload();
	await expect(heading).toHaveText(/Back to work,\s+Faizan\s*!/);

	await openWidgetSettings(page, 'Greeting');
	await page.getByRole('button', { name: 'Remove Back to work, {name}!' }).click();
	await expect(heading).toHaveText(/Good morning,/);
});
