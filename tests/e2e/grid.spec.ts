import { expect, siteIcons, test, openWidgetSettings } from './fixtures';

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('shows each site’s own icon', async ({ page }) => {
	const google = page.getByRole('link', { name: 'google', exact: true });
	await expect(google.locator('img')).toHaveAttribute(
		'src',
		'https://www.google.com/apple-touch-icon.png'
	);
});

test('falls back to the first letter when a site has no usable icon', async ({ page }) => {
	await page.route(siteIcons, (route) => route.fulfill({ body: 'not an image' }));
	await page.reload();
	const google = page.getByRole('link', { name: 'google', exact: true });
	await expect(google.locator('img')).toHaveCount(0);
	await expect(google).toContainText('g');
});

test('edits a bookmark from its pencil', async ({ page }) => {
	const pencil = page.getByRole('button', { name: 'Edit google' });
	await expect(pencil).toHaveCSS('opacity', '0');
	await page.getByRole('link', { name: 'google', exact: true }).hover();
	await expect(pencil).toHaveCSS('opacity', '1');

	await pencil.click();
	await page.getByLabel('Name', { exact: true }).fill('search');
	await page.getByRole('button', { name: 'Apply' }).click();
	await expect(page.getByRole('link', { name: 'search', exact: true })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('link', { name: 'search', exact: true })).toBeVisible();
});

test('takes the sharpest icon, not just the first that loads', async ({ page }) => {
	const svg = (size: number) =>
		`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"/>`;
	await page.route(siteIcons, (route) => {
		const url = route.request().url();
		if (url.endsWith('.svg')) return route.fulfill({ body: 'none' });
		const size = url.endsWith('/favicon-96x96.png') ? 128 : 16;
		return route.fulfill({ contentType: 'image/svg+xml', body: svg(size) });
	});
	await page.evaluate(() => localStorage.clear());
	await page.reload();
	await expect(
		page.getByRole('link', { name: 'google', exact: true }).locator('img')
	).toHaveAttribute('src', 'https://www.google.com/favicon-96x96.png');
});

test('does not look for icons again on a reload', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', (request) => {
		if (siteIcons.test(request.url())) requests.push(request.url());
	});

	// Sites without an icon are remembered too, so a reload asks for nothing at all.
	await page.route(siteIcons, (route) => route.fulfill({ body: 'not an image' }));
	await page.evaluate(() => localStorage.clear());
	await page.reload();
	await expect
		.poll(() => page.evaluate(() => localStorage.getItem('siteIcons')))
		.toContain('google');
	await page.waitForLoadState('networkidle');
	requests.length = 0;
	await page.reload();
	await page.waitForLoadState('networkidle');
	expect(requests.filter((url) => url.includes('www.google.com'))).toEqual([]);
});

test('changes the shape and size of the icons, and remembers them', async ({ page }) => {
	const icon = page.locator('.tiles .tile-icon').first();
	const before = (await icon.boundingBox())!.width;

	await openWidgetSettings(page, 'Bookmarks');
	await page.getByRole('radio', { name: 'circle' }).click();
	await page.getByRole('radio', { name: 'large' }).click();
	await expect(icon).toHaveCSS('border-radius', '50%');
	await page.reload();
	await expect(icon).toHaveCSS('border-radius', '50%');
	expect((await icon.boundingBox())!.width).toBeGreaterThan(before * 1.2);
});

test('looks for an icon again after a week', async ({ page }) => {
	const icon = page.getByRole('link', { name: 'google' }).locator('img');
	await expect(icon).toBeVisible();
	await page.evaluate(() => {
		const cache = JSON.parse(localStorage.getItem('siteIcons')!) as Record<string, { at: number }>;
		for (const entry of Object.values(cache)) entry.at -= 8 * 24 * 60 * 60 * 1000;
		localStorage.setItem('siteIcons', JSON.stringify(cache));
	});
	const again = page.waitForRequest(/www\.google\.com\/apple-touch-icon/);
	await page.reload();
	await again;
});
