import { expect, openSettings, startEditing, test } from './fixtures';

// Catches styling changes from Tailwind or UI library upgrades. Screenshots differ between
// operating systems, so this runs locally only.
test.skip(!!process.env.CI, 'screenshot baselines are machine-specific');

for (const theme of ['light', 'dark'] as const) {
	test(`looks unchanged (${theme})`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		await expect(page).toHaveScreenshot(`home-${theme}.png`);
		await startEditing(page);
		await expect(page).toHaveScreenshot(`editing-${theme}.png`, { animations: 'disabled' });
		await page.getByRole('button', { name: 'Cancel' }).click();
		await openSettings(page);
		await expect(page).toHaveScreenshot(`settings-${theme}.png`, { animations: 'disabled' });
	});
}
