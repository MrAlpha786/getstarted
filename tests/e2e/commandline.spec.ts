import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const input = (page: Page) => page.locator('#search-bar-input');
const onPage = (page: Page) => page.locator('[data-widget=productivity]').getByRole('listitem');
/** The items of the To-do checklist, as they are kept: 'milk', or 'milk ✓' once finished. */
const items = (page: Page) => () =>
	page.evaluate(() => {
		const notes = JSON.parse(localStorage.getItem('productivityNotes') ?? '[]');
		const list = notes.find((note: { title: string }) => note.title === 'To-do');
		return (list?.items ?? []).map(
			(i: { text: string; done: boolean }) => i.text + (i.done ? ' ✓' : '')
		);
	});

/** For a line that leaves the page. */
async function send(page: Page, line: string) {
	await input(page).fill(line);
	await input(page).press('Enter');
}

/** Sends a line and waits for it to be done: a line sent while one runs is not taken. */
async function run(page: Page, line: string) {
	await send(page, line);
	await expect(page.getByRole('search')).toHaveAttribute('aria-busy', 'false');
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test('/productivity:todo adds to the To-do checklist, and clears the line', async ({ page }) => {
	await run(page, '/productivity:todo buy milk');
	await expect(page.getByText('Added: buy milk')).toBeVisible();
	await expect(input(page)).toHaveValue('');
	await expect(onPage(page)).toHaveText([/To-do\s*0 of 1 done/]);
	// Still there after a reload.
	await page.reload();
	await expect(onPage(page)).toHaveText([/To-do\s*0 of 1 done/]);
	await expect.poll(items(page)).toEqual(['buy milk']);
});

test('a name that only one widget has works without its namespace', async ({ page }) => {
	await run(page, '/todo buy milk');
	await expect(page.getByText('Added: buy milk')).toBeVisible();
	await expect.poll(items(page)).toEqual(['buy milk']);
});

test('/productivity:check and /productivity:del take the number an item has in the app', async ({
	page
}) => {
	for (const text of ['milk', 'bread', 'eggs']) await run(page, `/productivity:todo ${text}`);
	await run(page, '/productivity:check 1');
	await expect(page.getByText('Finished: milk')).toBeVisible();
	await expect.poll(items(page)).toEqual(['milk ✓', 'bread', 'eggs']);

	await run(page, '/productivity:del 2');
	await expect(page.getByText('Deleted bread')).toBeVisible();
	await expect.poll(items(page)).toEqual(['milk ✓', 'eggs']);

	// The app shows the same items.
	await onPage(page).first().click();
	const app = page.locator('[data-applet=productivity]');
	await expect(app.getByRole('checkbox', { name: 'Done: milk' })).toBeChecked();
	await expect(app.getByRole('checkbox', { name: 'Done: eggs' })).not.toBeChecked();
});

test('reports a task that is not there, or no number, and keeps the line', async ({ page }) => {
	await run(page, '/productivity:del 4');
	await expect(page.getByText('There is no task 4')).toBeVisible();
	await expect(input(page)).toHaveValue('/productivity:del 4');
	await run(page, '/productivity:check milk');
	await expect(page.getByText('Give the number of a task: /productivity:check <id>')).toBeVisible();
});

test('an unknown or empty command is reported, with what was meant', async ({ page }) => {
	await run(page, '/nope x');
	await expect(page.getByText('Unknown command /nope')).toBeVisible();
	await expect(input(page)).toHaveValue('/nope x');
	await run(page, '/productivity');
	await expect(
		page.getByText(/Did you mean \/productivity:check, \/productivity:clear, \/productivity:del\?/)
	).toBeVisible();
	await run(page, '/productivity:todo');
	await expect(page.getByText('Say what to do: /productivity:todo <text>')).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('a line that only looks like a path is searched for', async ({ page }) => {
	await send(page, '/usr/bin');
	await expect(page).toHaveURL('https://www.google.com/search?q=%2Fusr%2Fbin');
});

test('finds a command by letters of its name, and Tab takes the only match', async ({ page }) => {
	await input(page).fill('/');
	await expect(page.getByRole('option')).toHaveCount(9);
	await input(page).fill('/zzz');
	await expect(page.getByRole('option')).toHaveCount(0);
	await input(page).fill('/todo');
	await expect(page.getByRole('option')).toHaveText(['/productivity:todo <text> Add a to-do']);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/productivity:todo ');
	await expect(input(page)).toBeFocused();
	// Once it is one command: how it is used.
	await expect(page.getByText('Add a to-do', { exact: true }).first()).toBeVisible();
	await expect(page.getByRole('option')).toHaveCount(0);
	await input(page).pressSequentially('write tests');
	await input(page).press('Enter');
	await expect.poll(items(page)).toEqual(['write tests']);
});

test('with several matches Tab first picks the best, and then takes it', async ({ page }) => {
	await input(page).fill('/productivity');
	await expect(page.getByRole('option')).toHaveCount(6);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/productivity');
	await expect(page.getByRole('option', { name: /\/productivity:check/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/productivity:check ');
});

test('picks a suggestion with the arrows and Enter, or a click, without running it', async ({
	page
}) => {
	await input(page).fill('/productivity:');
	for (let i = 0; i < 3; i++) await input(page).press('ArrowDown');
	await expect(page.getByRole('option', { name: /\/productivity:del/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await input(page).press('Enter');
	await expect(input(page)).toHaveValue('/productivity:del ');
	await expect(page.getByText('Give the number of a task')).toHaveCount(0);
	await input(page).fill('/');
	await page.getByRole('option', { name: /\/productivity:todo/ }).click();
	await expect(input(page)).toHaveValue('/productivity:todo ');
	await expect(input(page)).toBeFocused();
});

test('Escape closes the suggestions, and typing brings them back', async ({ page }) => {
	await input(page).fill('/');
	await input(page).press('Escape');
	await expect(page.getByRole('listbox')).toHaveCount(0);
	await input(page).press('t');
	await expect(page.getByRole('listbox')).toBeVisible();
});

test('the suggestions lie above the widgets after the search box', async ({ page }) => {
	await input(page).fill('/');
	const { x, y, width, height } = (await page.getByRole('option').first().boundingBox())!;
	const top = await page.evaluate(
		([px, py]) => document.elementFromPoint(px!, py!)?.closest('[role=option]') !== null,
		[x + width / 2, y + height / 2]
	);
	expect(top).toBe(true);
});

test('check, uncheck and clear work by number', async ({ page }) => {
	for (const text of ['milk', 'bread']) await run(page, `/productivity:todo ${text}`);
	await run(page, '/productivity:check 1');
	await run(page, '/productivity:uncheck 1');
	await expect.poll(items(page)).toEqual(['milk', 'bread']);
	await run(page, '/productivity:check 2');
	await run(page, '/productivity:clear');
	await expect(page.getByText('Cleared 1 finished')).toBeVisible();
	await expect.poll(items(page)).toEqual(['milk']);
	await run(page, '/productivity:note ideas');
	await expect(onPage(page)).toHaveText([/ideas/, /To-do/]);
});

test('/bookmarks:add adds an icon, and /bookmarks:del takes one away', async ({ page }) => {
	await run(page, '/bookmarks:add example.com Sample');
	await expect(page.getByText('Added: Sample')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Sample', exact: true })).toBeAttached();
	await page.reload();
	await expect(page.getByRole('link', { name: 'Sample', exact: true })).toBeAttached();
	await run(page, '/bookmarks:del sample');
	await expect(page.getByText('Deleted Sample')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Sample', exact: true })).toHaveCount(0);
});

test('/bookmarks:open goes to a bookmark', async ({ page }) => {
	await page.route(/google\.com\/?$/, (route) => route.fulfill({ body: 'stub' }));
	await send(page, '/bookmarks:open goo');
	await expect(page).toHaveURL('https://www.google.com/');
});

test('a name in two widgets needs its namespace', async ({ page }) => {
	await run(page, '/del 1');
	await expect(
		page.getByText('/del is in several widgets: use /bookmarks:del, /productivity:del')
	).toBeVisible();
	await expect(input(page)).toHaveValue('/del 1');
});

test('deleting by command offers Undo, as the app’s own button does', async ({ page }) => {
	for (const text of ['milk', 'bread']) await run(page, `/productivity:todo ${text}`);
	await run(page, '/productivity:del 1');
	await expect(page.getByText('Deleted milk')).toBeVisible();
	// One message, with the way back.
	await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(1);
	await expect.poll(items(page)).toEqual(['bread']);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect.poll(items(page)).toEqual(['milk', 'bread']);

	await run(page, '/productivity:check 2');
	await run(page, '/productivity:clear');
	// The earlier message may still be on screen: take the one for this change.
	const cleared = page.locator('[data-sonner-toast]', { hasText: 'Cleared 1 finished' });
	await cleared.getByRole('button', { name: 'Undo' }).click();
	await expect.poll(items(page)).toEqual(['milk', 'bread ✓']);

	await run(page, '/bookmarks:del github');
	await expect(page.getByRole('link', { name: 'github', exact: true })).toHaveCount(0);
	const github = page.locator('[data-sonner-toast]', { hasText: 'Deleted github' });
	await github.getByRole('button', { name: 'Undo' }).click();
	await expect(page.getByRole('link', { name: 'github', exact: true })).toBeAttached();
});

test('the widget list is plain, and a widget’s page ends with read-only sections', async ({
	page
}) => {
	await openSettings(page, 'Widgets');
	await expect(page.getByRole('tab', { name: 'Widgets' })).toBeVisible();
	await expect(page.getByRole('tab', { name: 'General' })).toHaveCount(0);
	// Nothing but names and switches in the list.
	await expect(page.getByText('Commands:')).toHaveCount(0);
	await expect(page.getByText('Needed by')).toHaveCount(0);

	await page.getByRole('button', { name: 'Productivity settings' }).click();
	const commands = page.getByRole('region', { name: 'Commands' });
	await expect(commands).toContainText('/productivity:todo <text>');
	await expect(commands).toContainText('/productivity:note <title>');
	// After the widget's own settings.
	const own = await page.getByLabel('Title').boundingBox();
	expect(own!.y).toBeLessThan((await commands.boundingBox())!.y);
	await expect(page.getByText('Off while')).toHaveCount(0);

	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'Search settings' }).click();
	const needed = page.getByRole('region', { name: 'Needed by' });
	await expect(needed).toContainText('Productivity');
	await expect(needed).toContainText('Its commands go quiet');
});

test('with the search box off, commands go quiet, and come back with it', async ({ page }) => {
	await openSettings(page, 'Widgets');
	await page.getByRole('button', { name: 'Search settings' }).click();
	await page.getByRole('switch', { name: 'Show Search' }).click();
	await expect(input(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'Productivity settings' }).click();
	await expect(page.getByText('Off while Search is off')).toBeVisible();
	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'Search settings' }).click();
	await page.getByRole('switch', { name: 'Show Search' }).click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	await run(page, '/productivity:todo back again');
	await expect(page.getByText('Added: back again')).toBeVisible();
});
