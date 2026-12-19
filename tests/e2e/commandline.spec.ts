import type { Page } from '@playwright/test';
import { expect, openSettings, test } from './fixtures';

const input = (page: Page) => page.locator('#search-bar-input');
const tasks = (page: Page) => page.getByRole('list', { name: 'Tasks' }).getByRole('listitem');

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

test('/todo:new adds a task to the to-do list, and clears the line', async ({ page }) => {
	await run(page, '/todo:new buy milk');
	await expect(page.getByText('Added: buy milk')).toBeVisible();
	await expect(input(page)).toHaveValue('');
	await expect(tasks(page)).toHaveText(['buy milk']);
	// Still there after a reload.
	await page.reload();
	await expect(tasks(page)).toHaveText(['buy milk']);
});

test('a name that only one widget has works without its namespace', async ({ page }) => {
	await run(page, '/new buy milk');
	await expect(page.getByText('Added: buy milk')).toBeVisible();
	await expect(tasks(page)).toHaveText(['buy milk']);
});

test('shows each task’s number, and /todo:check and /todo:del take it', async ({ page }) => {
	for (const text of ['milk', 'bread', 'eggs']) await run(page, `/todo:new ${text}`);
	await expect(tasks(page)).toHaveText(['milk', 'bread', 'eggs']);
	// The numbers are on the page, but not in the tasks' text.
	const numbers = () =>
		tasks(page).evaluateAll((items) => items.map((li) => getComputedStyle(li, '::before').content));
	await expect.poll(numbers).toEqual(['"1"', '"2"', '"3"']);

	await run(page, '/todo:check 1');
	await expect(page.getByText('Finished: milk')).toBeVisible();
	await expect(page.getByRole('checkbox', { name: 'Done: milk' })).toBeChecked();
	// Finished tasks are listed last, and so are numbered last.
	await expect(tasks(page)).toHaveText(['bread', 'eggs', 'milk']);

	await run(page, '/todo:del 2');
	await expect(page.getByText('Deleted eggs')).toBeVisible();
	await expect(tasks(page)).toHaveText(['bread', 'milk']);
	await page.reload();
	await expect(tasks(page)).toHaveText(['bread', 'milk']);
});

test('reports a task that is not there, or no number, and keeps the line', async ({ page }) => {
	await run(page, '/todo:del 4');
	await expect(page.getByText('There is no task 4')).toBeVisible();
	await expect(input(page)).toHaveValue('/todo:del 4');
	await run(page, '/todo:check milk');
	await expect(page.getByText('Give the number of a task: /todo:check <id>')).toBeVisible();
});

test('an unknown or empty command is reported, with what was meant', async ({ page }) => {
	await run(page, '/nope x');
	await expect(page.getByText('Unknown command /nope')).toBeVisible();
	await expect(input(page)).toHaveValue('/nope x');
	await run(page, '/todo');
	await expect(
		page.getByText(/Did you mean \/todo:check, \/todo:clear, \/todo:del\?/)
	).toBeVisible();
	await run(page, '/todo:new');
	await expect(page.getByText('Say what to do: /todo:new <text>')).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('a line that only looks like a path is searched for', async ({ page }) => {
	await send(page, '/usr/bin');
	await expect(page).toHaveURL('https://www.google.com/search?q=%2Fusr%2Fbin');
});

test('finds a command by letters of its name, and Tab takes the only match', async ({ page }) => {
	await input(page).fill('/');
	await expect(page.getByRole('option')).toHaveCount(11);
	await input(page).fill('/zzz');
	await expect(page.getByRole('option')).toHaveCount(0);
	await input(page).fill('/new');
	await expect(page.getByRole('option')).toHaveText(['/todo:new <text> Add a task']);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/todo:new ');
	await expect(input(page)).toBeFocused();
	// Once it is one command: how it is used.
	await expect(page.getByText('Add a task')).toBeVisible();
	await expect(page.getByRole('option')).toHaveCount(0);
	await input(page).pressSequentially('write tests');
	await input(page).press('Enter');
	await expect(tasks(page)).toHaveText(['write tests']);
});

test('with several matches Tab first picks the best, and then takes it', async ({ page }) => {
	await input(page).fill('/todo');
	await expect(page.getByRole('option')).toHaveCount(8);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/todo');
	await expect(page.getByRole('option', { name: /\/todo:check/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await input(page).press('Tab');
	await expect(input(page)).toHaveValue('/todo:check ');
});

test('picks a suggestion with the arrows and Enter, or a click, without running it', async ({
	page
}) => {
	await input(page).fill('/todo:');
	for (let i = 0; i < 3; i++) await input(page).press('ArrowDown');
	await expect(page.getByRole('option', { name: /\/todo:del/ })).toHaveAttribute(
		'aria-selected',
		'true'
	);
	await input(page).press('Enter');
	await expect(input(page)).toHaveValue('/todo:del ');
	await expect(page.getByText('Give the number of a task')).toHaveCount(0);
	await input(page).fill('/');
	await page.getByRole('option', { name: /\/todo:new/ }).click();
	await expect(input(page)).toHaveValue('/todo:new ');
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

test('the new to-do commands change a task by its number', async ({ page }) => {
	for (const text of ['milk', 'bread']) await run(page, `/todo:new ${text}`);
	await run(page, '/todo:star 2');
	await expect(page.getByRole('button', { name: 'Important: bread' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await run(page, '/todo:edit 1 oat milk');
	await expect(tasks(page)).toHaveText(['oat milk', 'bread']);
	await run(page, '/todo:due 1 2020-03-01');
	await expect(tasks(page).first()).toContainText('2020');
	await run(page, '/todo:check 1');
	await expect(page.getByRole('checkbox', { name: 'Done: oat milk' })).toBeChecked();
	await run(page, '/todo:uncheck 2');
	await expect(page.getByRole('checkbox', { name: 'Done: oat milk' })).not.toBeChecked();
	await run(page, '/todo:check 2');
	await run(page, '/todo:clear');
	await expect(page.getByText('Cleared 1 finished')).toBeVisible();
	await expect(tasks(page)).toHaveCount(1);
	await expect(tasks(page)).toContainText('oat milk');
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
		page.getByText('/del is in several widgets: use /bookmarks:del, /todo:del')
	).toBeVisible();
	await expect(input(page)).toHaveValue('/del 1');
});

test('deleting by command offers Undo, as the widget’s own button does', async ({ page }) => {
	for (const text of ['milk', 'bread']) await run(page, `/todo:new ${text}`);
	await run(page, '/todo:del 1');
	await expect(page.getByText('Deleted milk')).toBeVisible();
	// One message, with the way back.
	await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(1);
	await expect(tasks(page)).toHaveText(['bread']);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(tasks(page)).toHaveText(['milk', 'bread']);

	await run(page, '/todo:check 2');
	await run(page, '/todo:clear');
	// The earlier message may still be on screen: take the one for this change.
	const cleared = page.locator('[data-sonner-toast]', { hasText: 'Cleared 1 finished' });
	await cleared.getByRole('button', { name: 'Undo' }).click();
	await expect(tasks(page)).toHaveText(['milk', 'bread']);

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

	await page.getByRole('button', { name: 'To-do list settings' }).click();
	const commands = page.getByRole('region', { name: 'Commands' });
	await expect(commands).toContainText('/todo:new <text>');
	await expect(commands).toContainText('/todo:due <id> <today|tomorrow|YYYY-MM-DD|none>');
	// After the widget's own settings.
	const own = await page.getByLabel('Title').boundingBox();
	expect(own!.y).toBeLessThan((await commands.boundingBox())!.y);
	await expect(page.getByText('Off while')).toHaveCount(0);

	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'Search settings' }).click();
	const needed = page.getByRole('region', { name: 'Needed by' });
	await expect(needed).toContainText('To-do list');
	await expect(needed).toContainText('Its commands go quiet');
});

test('with the search box off, commands go quiet, and come back with it', async ({ page }) => {
	await openSettings(page, 'Widgets');
	await page.getByRole('button', { name: 'Search settings' }).click();
	await page.getByRole('switch', { name: 'Show Search' }).click();
	await expect(input(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'To-do list settings' }).click();
	await expect(page.getByText('Off while Search is off')).toBeVisible();
	await page.getByRole('button', { name: 'Back to widgets' }).click();
	await page.getByRole('button', { name: 'Search settings' }).click();
	await page.getByRole('switch', { name: 'Show Search' }).click();
	await page.getByRole('button', { name: 'Close settings' }).click();
	await run(page, '/todo:new back again');
	await expect(page.getByText('Added: back again')).toBeVisible();
});
