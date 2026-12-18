import { expect, test, openWidgetSettings } from './fixtures';

// Runs the Firefox code path in Chromium with a stand-in for the `browser` API.
test('Firefox: the chosen search engine is saved and used', async ({ page }) => {
	await page.addInitScript(() => {
		const read = () => JSON.parse(localStorage.getItem('fake-sync') ?? '{}');
		const nothing = { get: async () => ({}), set: async () => {} };
		Object.assign(window, {
			browser: {
				runtime: { id: 'test' },
				storage: {
					local: nothing,
					sync: {
						get: async (key: string) => ({ [key]: read()[key] }),
						set: async (items: object) =>
							localStorage.setItem('fake-sync', JSON.stringify({ ...read(), ...items }))
					},
					onChanged: { addListener: () => {} }
				}
			}
		});
	});
	await page.goto('/');

	await openWidgetSettings(page, 'Search');
	await page.locator('#search-engine').click();
	await page.getByRole('option', { name: 'DuckDuckGo' }).click();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('complementary')).toHaveCount(0);
	await page.reload();

	const search = page.locator('#search-bar-input');
	await expect(search).toHaveAttribute('placeholder', 'Search DuckDuckGo...');
	await search.fill('hello');
	await search.press('Enter');
	await expect(page).toHaveURL('https://duckduckgo.com/?q=hello');
});
