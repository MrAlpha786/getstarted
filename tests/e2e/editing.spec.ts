import type { Page } from '@playwright/test';
import { addBookmark, drag, expect, test, openWidgetSettings } from './fixtures';

const icons = (page: Page) => page.locator('a.tile-link');
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const deleted = (page: Page) => page.getByText('Deleted google');

async function hover(page: Page, name: string) {
	await link(page, name).hover();
	await page.getByRole('button', { name: `Edit ${name}` }).click();
}

/** Picks up an icon and carries it to the delete area, without letting go. */
async function carryDown(page: Page, name: string) {
	const box = (await link(page, name).boundingBox())!;
	const { height } = page.viewportSize()!;
	await page.mouse.move(box.x + box.width / 2, box.y + 20);
	await page.mouse.down();
	for (let step = 1; step <= 20; step++) {
		await page.mouse.move(box.x + box.width / 2, box.y + ((height - 30 - box.y) * step) / 20);
		await page.waitForTimeout(40);
	}
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
	// The bookmarks load after the page does.
	await expect(icons(page).first()).toBeVisible();
});

test('shows two rows to a page, with dots to turn between them', async ({ page }) => {
	const rows = await page
		.getByRole('list', { name: 'Bookmarks, page 1' })
		.getByRole('listitem')
		.evaluateAll((tiles) => new Set(tiles.map((t) => (t as HTMLElement).offsetTop)).size);
	expect(rows).toBe(2);
	await expect(link(page, 'google')).toBeInViewport();
	await expect(link(page, 'telegram')).not.toBeInViewport();

	await page.getByRole('button', { name: 'Page 2' }).click();
	await expect(link(page, 'telegram')).toBeInViewport();
	await expect(link(page, 'google')).not.toBeInViewport();

	await page.mouse.move(640, 400);
	await page.mouse.wheel(-100, 0);
	await expect(link(page, 'google')).toBeInViewport();
});

test('has an add tile the same size as the others', async ({ page }) => {
	const last = page.locator('.tile').last();
	await expect(last).toContainText('Add');
	const first = (await page.locator('.tile').first().boundingBox())!;
	const add = (await last.boundingBox())!;
	expect([add.width, add.height]).toEqual([first.width, first.height]);
});

test('carries an icon past the side to another page', async ({ page }) => {
	const box = (await link(page, 'google').boundingBox())!;
	const grid = (await page.locator('.pager').boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + 20);
	await page.mouse.down();
	await page.mouse.move(grid.x + grid.width + 20, box.y + 20, { steps: 20 });
	await expect(page.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
		'aria-current',
		'true'
	);
	const target = (await link(page, 'zoom').boundingBox())!;
	await page.mouse.move(target.x + target.width / 2, target.y + 20, { steps: 20 });
	await page.waitForTimeout(400);
	await page.mouse.up();
	const second = page.getByRole('list', { name: 'Bookmarks, page 2' });
	await expect(second.getByRole('link', { name: 'google' })).toBeVisible();
	await page.reload();
	await expect(second.getByRole('link', { name: 'google' })).toBeAttached();
});

test('adds a bookmark at the end from just an address', async ({ page }) => {
	await addBookmark(page, 'www.example.com');
	await expect(link(page, 'example')).toHaveAttribute('href', 'https://www.example.com');
	await page.reload();
	await expect(icons(page).last()).toHaveText('example');
});

test('refuses an address that is not a web address', async ({ page }) => {
	await addBookmark(page, 'javascript:alert(1)', 'bad');
	await expect(page.getByRole('dialog')).toContainText('Must be a valid URL');
});

test('deletes from the editor, and can undo it', async ({ page }) => {
	await hover(page, 'google');
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(link(page, 'google')).toHaveCount(0);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(icons(page).first()).toHaveText('google');
});

test('holding an icon and dragging it reorders, also across the old categories', async ({
	page
}) => {
	const box = (await link(page, 'google').boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + 20);
	await page.mouse.down();
	await expect(page.locator('li.tile-lifted')).toHaveCount(1);
	await page.mouse.up();

	await drag(page, icons(page).nth(0), icons(page).nth(6));
	await expect(icons(page).nth(6)).toHaveText('google');
	await expect(page).toHaveURL('/'); // a drag is not a click
	await page.reload();
	await expect(icons(page).nth(6)).toHaveText('google');
});

test('holding an icon and letting go does not open it', async ({ page }) => {
	const box = (await link(page, 'google').boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + 20);
	await page.mouse.down();
	await page.waitForTimeout(500);
	await page.mouse.up();
	await expect(page).toHaveURL('/');
});

test('turns red at the bottom, and dropping there deletes', async ({ page }) => {
	await carryDown(page, 'google');
	await expect(page.locator('.delete-overlay')).toHaveText('');
	await expect(page.locator('.delete-overlay')).toHaveCSS('box-shadow', /220, 38, 38/);
	await page.mouse.up();
	await expect(link(page, 'google')).toHaveCount(0);
	await expect(deleted(page)).toBeVisible();
	await page.reload();
	await expect(link(page, 'google')).toHaveCount(0);
});

test('dropping anywhere else outside the grid keeps the bookmark', async ({ page }) => {
	await drag(page, link(page, 'google'), page.getByRole('heading', { level: 1 }));
	await expect(page.locator('.delete-overlay')).toHaveCount(0);
	await expect(icons(page).first()).toHaveText('google');
});

test('moves and deletes the focused bookmark with the keyboard', async ({ page }) => {
	await link(page, 'google').focus();
	await page.keyboard.press('Shift+ArrowRight');
	await expect(icons(page).first()).toHaveText('drive');

	await link(page, 'google').focus();
	await page.keyboard.press('Delete');
	await expect(link(page, 'google')).toHaveCount(0);
});

test('changes the name in settings, but not to an empty one', async ({ page }) => {
	await openWidgetSettings(page, 'Greeting');
	await page.getByLabel('Your name').fill('Ada');
	await page.getByLabel('Your name').press('Tab');
	await page.reload();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');

	await openWidgetSettings(page, 'Greeting');
	await page.getByLabel('Your name').fill('');
	await page.getByLabel('Your name').press('Tab');
	await expect(page.getByText('Username is required')).toBeVisible();
	await expect(page.getByLabel('Theme Toggle')).toHaveText('Ada');
});

test('moving into the second row does not delete', async ({ page }) => {
	const count = await icons(page).count();
	await drag(page, icons(page).first(), icons(page).nth(9));
	await expect(page.locator('.delete-overlay')).toHaveCount(0);
	await expect(icons(page)).toHaveCount(count);
	await expect(icons(page).nth(9)).toHaveText('google');
});
