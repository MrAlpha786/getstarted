import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openSettings, openWidgetSettings, test } from './fixtures';

/** Every rule axe has for WCAG 2.2 A and AA, and its best practices. */
async function violations(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
		.analyze();
	return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

const now = Date.now();
const notes = [
	{ id: 'a', kind: 'text', title: 'Trip ideas', body: 'Lisbon in May', pinned: true, updated: now },
	{
		id: 'b',
		kind: 'list',
		title: 'Chores',
		items: [
			{ id: '1', text: 'Buy milk', done: true },
			{ id: '2', text: 'Call the plumber', done: false }
		],
		updated: now - 1000
	}
];

for (const scheme of ['light', 'dark'] as const) {
	test.describe(`${scheme} colors`, () => {
		test.beforeEach(async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
			await page.goto('/');
			await page.evaluate(
				(value) => localStorage.setItem('productivityNotes', JSON.stringify(value)),
				notes
			);
			await page.reload();
			await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
		});

		test('the page', async ({ page }) => {
			expect(await violations(page)).toEqual([]);
		});

		test('the command suggestions', async ({ page }) => {
			await page.locator('#search-bar-input').fill('/pro');
			await expect(page.getByRole('option').first()).toBeVisible();
			expect(await violations(page)).toEqual([]);
		});

		test('the notes app, with a text note and a checklist', async ({ page }) => {
			await page.getByRole('button', { name: 'Open Notes' }).click();
			const app = page.locator('[data-applet=productivity]');
			await expect(app.getByRole('textbox', { name: 'Title' })).toHaveValue('Trip ideas');
			expect(await violations(page)).toEqual([]);
			await app.getByRole('button', { name: /^Chores/ }).click();
			await expect(app.getByRole('checkbox', { name: 'Done: Buy milk' })).toBeVisible();
			expect(await violations(page)).toEqual([]);
		});

		test('the clock’s applet', async ({ page }) => {
			await page.getByRole('button', { name: 'Open clocks' }).click();
			await expect(page.getByRole('dialog')).toBeVisible();
			expect(await violations(page)).toEqual([]);
		});

		for (const section of ['Theme', 'Widgets', 'Backup']) {
			test(`settings, ${section}`, async ({ page }) => {
				await openSettings(page, section);
				expect(await violations(page)).toEqual([]);
			});
		}

		for (const widget of ['Productivity', 'Clock', 'Greeting', 'Search', 'Bookmarks']) {
			test(`the ${widget} settings`, async ({ page }) => {
				await openWidgetSettings(page, widget);
				expect(await violations(page)).toEqual([]);
			});
		}
	});
}

test.describe('with the keyboard and a screen reader', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
		await page.evaluate(
			(value) => localStorage.setItem('productivityNotes', JSON.stringify(value)),
			notes
		);
		await page.reload();
	});

	test('an applet opens from its button, is named, and gives focus back when closed', async ({
		page
	}) => {
		const opener = page.getByRole('button', { name: 'Open Notes' });
		await opener.focus();
		await page.keyboard.press('Enter');
		const dialog = page.getByRole('dialog', { name: 'Productivity' });
		await expect(dialog).toBeVisible();
		// Focus is inside, and stays there however far one tabs.
		for (let i = 0; i < 12; i++) {
			await page.keyboard.press('Tab');
			expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
		}
		await page.keyboard.press('Escape');
		await expect(dialog).toHaveCount(0);
		await expect(opener).toBeFocused();
	});

	test('the clock’s applet gives focus back too', async ({ page }) => {
		const opener = page.getByRole('button', { name: 'Open clocks' });
		await opener.focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('dialog')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(opener).toBeFocused();
	});

	test('a note is written, and a checklist made, without the mouse', async ({ page }) => {
		const app = page.locator('[data-applet=productivity]');
		await page.getByRole('button', { name: 'New note' }).focus();
		await page.keyboard.press('Enter');
		await expect(app.getByRole('textbox', { name: 'Title' })).toBeFocused();
		await page.keyboard.type('Plan');
		// Enter in the title goes on to the text.
		await page.keyboard.press('Enter');
		await expect(app.getByRole('textbox', { name: 'Text' })).toBeFocused();
		await page.keyboard.type('first, then second');

		await app.getByRole('button', { name: 'New checklist' }).focus();
		await page.keyboard.press('Enter');
		await expect(app.getByRole('textbox', { name: 'Title' })).toBeFocused();
		await page.keyboard.type('Steps');
		await app.getByRole('button', { name: 'Add item' }).focus();
		await page.keyboard.press('Enter');
		await page.keyboard.type('one');
		await page.keyboard.press('Enter');
		await page.keyboard.type('two');
		// A box is ticked with Space.
		await app.getByRole('checkbox', { name: 'Done: one' }).focus();
		await page.keyboard.press('Space');
		await expect(app.getByRole('checkbox', { name: 'Done: one' })).toBeChecked();
		// Backspace in an empty item takes it away, and focus goes to the one before.
		await app.getByRole('textbox', { name: 'Item 2' }).focus();
		// The text, 'two', and then the empty item.
		for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
		await expect(app.getByRole('textbox', { name: 'Item 1' })).toBeFocused();
		await expect(app.getByRole('textbox', { name: 'Item 2' })).toHaveCount(0);
	});

	test('deleting a note leaves focus in the app', async ({ page }) => {
		const app = page.locator('[data-applet=productivity]');
		await page.getByRole('button', { name: 'Open Notes' }).click();
		await app.getByRole('button', { name: 'Delete note' }).click();
		await expect(app.getByRole('searchbox', { name: 'Search notes' })).toBeFocused();
	});

	test('the notes have names a screen reader can say', async ({ page }) => {
		const app = page.locator('[data-applet=productivity]');
		await page.getByRole('button', { name: 'Open Notes' }).click();
		await expect(app.getByRole('complementary', { name: 'All notes' })).toBeVisible();
		await expect(app.getByRole('region', { name: 'Note', exact: true })).toBeVisible();
		await expect(app.getByRole('button', { name: /^Trip ideas/ })).toHaveAttribute(
			'aria-current',
			'true'
		);
		await expect(app.getByRole('button', { name: 'Unpin note' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await app.getByRole('button', { name: 'Unpin note' }).click();
		await expect(app.getByRole('button', { name: 'Pin note' })).toHaveAttribute(
			'aria-pressed',
			'false'
		);
	});

	test('asking for less motion stops transitions and animations', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.getByRole('button', { name: 'Open Notes' }).click();
		const durations = await page
			.locator('[data-applet=productivity] aside button')
			.first()
			.evaluate((el) => getComputedStyle(el).transitionDuration);
		expect(parseFloat(durations)).toBeLessThan(0.001);
	});
});

test.describe('on a small screen, or zoomed in', () => {
	test.use({ viewport: { width: 320, height: 844 }, reducedMotion: 'reduce' });

	test('nothing needs scrolling sideways, on the page or in the notes app', async ({ page }) => {
		await page.goto('/');
		await page.evaluate(
			(value) => localStorage.setItem('productivityNotes', JSON.stringify(value)),
			notes
		);
		await page.reload();
		const wide = () =>
			page.evaluate(
				() => document.documentElement.scrollWidth > document.documentElement.clientWidth
			);
		expect(await wide()).toBe(false);
		await page.getByRole('button', { name: 'Open Notes' }).click();
		const dialog = page.getByRole('dialog', { name: 'Productivity' });
		await expect(dialog).toBeVisible();
		expect(await wide()).toBe(false);
		expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
		expect(await violations(page)).toEqual([]);
	});
});
