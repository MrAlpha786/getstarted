import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import defaultConfig from '@/core/defaults';
import { userConfig } from '@/core/config.svelte';
import { widgetState } from '@/core/widget-state.svelte';
import { toast } from 'svelte-sonner';
import { openUrl } from '@/platform/navigate';
import { inOrder } from '@/widgets/bookmarks/changes';
import * as bookmarkActions from '@/widgets/bookmarks/actions';
import * as bookmarkCommands from '@/widgets/bookmarks/commands';
import bookmarksConfig from '@/widgets/bookmarks/config';
import todoConfig from '@/widgets/todo/config';
import { parseDue } from '@/widgets/todo/list';
import { collectCommands, execute, resolve } from '@/features/commandline/commands';
import { COMMANDLINE_WIDGET, usage, type Command } from '@/features/commandline/define';
import { searchCommands } from '@/features/commandline/fuzzy';
import { parseInput } from '@/features/commandline/parse';
import { complete, suggest } from '@/features/commandline/suggest';
import { defineWidget, type ComponentLoader } from '@/features/grid/define';
import { dependencyInfo, dependents, hasInfo } from '@/features/grid/dependencies';
import { isActive, setEnabled } from '@/features/grid/enabled.svelte';
import { createRegistry } from '@/features/grid/registry';
import * as todoActions from '@/widgets/todo/actions';
import * as todoCommands from '@/widgets/todo/commands';
import { getTasks, setTasks, watchTasks } from '@/widgets/todo/store';
import { registry } from '@/widgets/registry';

vi.mock('@/platform/navigate', () => ({ openUrl: vi.fn() }));
vi.mock('svelte-sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }) }));
const toasts = vi.mocked(toast);
/** The message last shown, and the way back that it offers. */
type Shown = [string, { action: { label: string; onClick: () => Promise<unknown> } }];
const lastToast = () => {
	const [message, options] = toasts.mock.lastCall as unknown as Shown;
	return { message, undo: options.action };
};

const command = (name: string, run: Command['run'] = async () => {}, args?: string): Command => ({
	name,
	description: name,
	args,
	run
});
const ids = (list: { id: string }[]) => list.map((c) => c.id);

describe('parsing a line', () => {
	it('takes a slash and a word as a command, with the rest as its arguments', () => {
		expect(parseInput('/todo:new buy milk')).toEqual({
			kind: 'command',
			name: 'todo:new',
			args: 'buy milk'
		});
		expect(parseInput('  /NEW   a  b ')).toEqual({ kind: 'command', name: 'new', args: 'a  b' });
		expect(parseInput('/new')).toEqual({ kind: 'command', name: 'new', args: '' });
		expect(parseInput('/new a\nb')).toEqual({ kind: 'command', name: 'new', args: 'a\nb' });
		// Not yet a known command, but not a search either.
		expect(parseInput('/todo:').kind).toBe('command');
	});

	it('searches for everything else, including what only looks like a path', () => {
		expect(parseInput(' hello world ')).toEqual({ kind: 'search', query: 'hello world' });
		expect(parseInput('todo /todo:new')).toEqual({ kind: 'search', query: 'todo /todo:new' });
		for (const line of ['/', '/ todo', '/usr/bin', '/1up', '//', '/:new', '/a:b:c', '/a:b/c']) {
			expect(parseInput(line).kind).toBe('search');
		}
	});

	it('ignores an empty line', () => {
		expect(parseInput('  ')).toEqual({ kind: 'empty' });
	});
});

describe('namespaces', () => {
	const sources = [
		{ id: 'clock', commands: [command('locale'), command('zone')] },
		{ id: 'greeting', commands: [command('locale')] },
		{ id: 'bad-1', commands: [command('Bad')] },
		{ id: '1st', commands: [command('fine')] },
		{ id: 'same', commands: [command('x'), command('x')] }
	];
	const { commands, errors } = collectCommands(sources);

	it('lets two widgets have a command of the same name', () => {
		expect(ids(commands)).toEqual(['clock:locale', 'clock:zone', 'greeting:locale', 'same:x']);
		expect(commands[0]).toMatchObject({ namespace: 'clock', name: 'locale' });
	});

	it('leaves out an invalid name or namespace, and a name a widget has twice', () => {
		expect(errors).toHaveLength(3);
	});

	it('finds a command by its whole id, or by its name when no other widget has it', () => {
		expect(resolve('clock:locale', commands)).toMatchObject({ kind: 'found' });
		expect(resolve('GREETING:locale', commands)).toMatchObject({
			kind: 'found',
			command: { id: 'greeting:locale' }
		});
		expect(resolve('zone', commands)).toMatchObject({
			kind: 'found',
			command: { id: 'clock:zone' }
		});
		expect(resolve('greeting:zone', commands).kind).toBe('none');
		expect(resolve('zon', commands).kind).toBe('none');
		const both = resolve('locale', commands);
		expect(both.kind === 'ambiguous' && ids(both.commands)).toEqual([
			'clock:locale',
			'greeting:locale'
		]);
	});

	it('runs the one named, and asks for the namespace when a name is in several', async () => {
		const ran: string[] = [];
		const list = collectCommands([
			{ id: 'clock', commands: [command('locale', async () => void ran.push('clock'))] },
			{ id: 'greeting', commands: [command('locale', async () => void ran.push('greeting'))] }
		]).commands;
		await execute('/greeting:locale', list);
		await execute('/clock:locale', list);
		expect(ran).toEqual(['greeting', 'clock']);
		expect(await execute('/locale', list)).toEqual({
			kind: 'failed',
			message: '/locale is in several widgets: use /clock:locale, /greeting:locale'
		});
		expect(ran).toEqual(['greeting', 'clock']);
	});
});

describe('fuzzy search', () => {
	const { commands } = collectCommands([
		{ id: 'todo', commands: [command('new'), command('check'), command('del')] },
		{ id: 'clock', commands: [command('locale'), command('newyear')] },
		{ id: 'greeting', commands: [command('locale')] }
	]);
	const found = (word: string) => ids(searchCommands(word, commands));

	it('puts the name itself first, then names and namespaces that start so', () => {
		expect(found('new')).toEqual(['todo:new', 'clock:newyear']);
		expect(found('todo')).toEqual(['todo:check', 'todo:del', 'todo:new']);
		expect(found('todo:n')).toEqual(['todo:new']);
	});

	it('finds a command by letters from the middle, and by letters in order', () => {
		expect(found('ock')).toEqual(['clock:locale', 'clock:newyear']);
		expect(found('tdl')).toEqual(['todo:del']);
		expect(found('tn')).toEqual(['todo:new']);
		// Letters in order must begin a namespace or a name, not fall anywhere.
		expect(found('ne')).toEqual(['clock:newyear', 'todo:new']);
		expect(found('ocl')).toEqual([]);
	});

	it('lists them all for nothing typed, and none for what matches nothing', () => {
		expect(found('')).toHaveLength(6);
		expect(found('zzz')).toEqual([]);
		expect(found('NEW')).toEqual(['todo:new', 'clock:newyear']);
	});

	it('prefers the tighter match among the letters in order', () => {
		const list = collectCommands([
			{ id: 'zz', commands: [command('axxc'), command('axc')] }
		]).commands;
		expect(ids(searchCommands('ac', list))).toEqual(['zz:axc', 'zz:axxc']);
	});
});

describe('executing a line', () => {
	const commands = collectCommands([
		{
			id: 'x',
			commands: [
				command('say', async (args) => `said ${args}`),
				command('quiet'),
				command('bad', async () => Promise.reject(new Error('No good'))),
				command('odd', async () => Promise.reject('text'))
			]
		}
	]).commands;

	it('hands a search back and runs a command by its id or name', async () => {
		expect(await execute('a b', commands)).toEqual({ kind: 'search', query: 'a b' });
		expect(await execute('/x:say hi', commands)).toEqual({ kind: 'done', message: 'said hi' });
		expect(await execute('/say hi', commands)).toEqual({ kind: 'done', message: 'said hi' });
		expect(await execute('/quiet', commands)).toEqual({ kind: 'done', message: undefined });
		expect(await execute(' ', commands)).toEqual({ kind: 'done' });
	});

	it('reports a command that is unknown or fails, and never throws', async () => {
		expect(await execute('/nope x', commands)).toEqual({
			kind: 'failed',
			message: 'Unknown command /nope'
		});
		expect(await execute('/bad', commands)).toEqual({ kind: 'failed', message: 'No good' });
		expect(await execute('/x:odd', commands)).toEqual({ kind: 'failed', message: '/x:odd failed' });
	});

	it('suggests what was meant for a word that is not a command', async () => {
		expect(await execute('/x', commands)).toEqual({
			kind: 'failed',
			message: 'Unknown command /x. Did you mean /x:bad, /x:odd, /x:quiet?'
		});
		expect(await execute('/x:', commands)).toMatchObject({
			message: expect.stringContaining('Did you mean')
		});
	});
});

describe('suggestions', () => {
	const { commands } = collectCommands([
		{
			id: 'todo',
			commands: [command('new', undefined, '<text>'), command('del', undefined, '<id>')]
		},
		{ id: 'clock', commands: [command('locale')] },
		{ id: 'greeting', commands: [command('locale')] }
	]);
	const names = (line: string) => {
		const found = suggest(line, commands);
		return found?.kind === 'names' ? ids(found.commands) : found;
	};

	it('lists the commands fuzzily matched while one is typed', () => {
		expect(names('/')).toEqual(['clock:locale', 'greeting:locale', 'todo:del', 'todo:new']);
		expect(names(' /ne')).toEqual(['todo:new']);
		expect(names('/todo:')).toEqual(['todo:del', 'todo:new']);
		expect(names('/LOC')).toEqual(['clock:locale', 'greeting:locale']);
	});

	it('shows how a command is used once it is followed by a space', () => {
		expect(suggest('/todo:new ', commands)).toMatchObject({
			kind: 'usage',
			command: { id: 'todo:new' }
		});
		expect(suggest('/DEL 3', commands)).toMatchObject({
			kind: 'usage',
			command: { id: 'todo:del' }
		});
		// A name in several widgets could be either.
		expect(suggest('/locale ', commands)).toBeNull();
	});

	it('says nothing for a search, an unknown command or an empty line', () => {
		for (const line of ['', 'todo', 'a /new', '/zzz', '/zzz x', '/usr/bin', '/todo x']) {
			expect(suggest(line, commands)).toBeNull();
		}
	});

	it('completes to a line ready for its arguments, and writes a command out with them', () => {
		const [first] = searchCommands('todo:new', commands);
		expect(complete(first!)).toBe('/todo:new ');
		expect(usage(first!)).toBe('/todo:new <text>');
		expect(usage(commands.find((c) => c.id === 'clock:locale')!)).toBe('/clock:locale');
		expect(parseInput(complete(first!))).toEqual({ kind: 'command', name: 'todo:new', args: '' });
	});
});

const { add, check, del } = todoCommands;

describe('the to-do list commands', () => {
	const texts = async () => (await getTasks()).map((task) => task.text);
	const todo = () => collectCommands(registry.widgets).commands;
	const task = (id: string, done = false) => ({ id, text: id, done, important: false });

	beforeEach(() => localStorage.clear());

	it('are offered under the widget’s name', () => {
		expect(ids(todo().filter((c) => c.namespace === 'todo'))).toEqual([
			'todo:new',
			'todo:check',
			'todo:uncheck',
			'todo:star',
			'todo:edit',
			'todo:due',
			'todo:del',
			'todo:clear'
		]);
		expect(collectCommands(registry.widgets).errors).toEqual([]);
	});

	it('/todo:new adds a task, and asks for one', async () => {
		expect(await add('  buy milk ')).toBe('Added: buy milk');
		await add('walk');
		expect(await texts()).toEqual(['buy milk', 'walk']);
		await expect(add('  ')).rejects.toThrow('/todo:new <text>');
		await expect(add('x'.repeat(201))).rejects.toThrow('at most 200');
		expect(await texts()).toEqual(['buy milk', 'walk']);
	});

	it('/todo:check finishes the task with that number, as the list numbers them', async () => {
		// Finished tasks are listed last: b, c, then a.
		await setTasks([task('a', true), task('b'), task('c')]);
		expect(await check('1')).toBe('Finished: b');
		// Now c is first, then a and b.
		expect(await check('1')).toBe('Finished: c');
		// All are finished, so they are listed as stored.
		expect(await check('3')).toBe('Already finished: c');
		expect(await check('2')).toBe('Already finished: b');
		expect((await getTasks()).map((t) => [t.id, t.done])).toEqual([
			['a', true],
			['b', true],
			['c', true]
		]);
	});

	it('/todo:del removes the task with that number', async () => {
		await setTasks([task('a'), task('b', true), task('c')]);
		// Listed as a, c, b.
		// The message, with its Undo, is the action's, so the command adds none.
		expect(await del('2')).toBeUndefined();
		expect(lastToast().message).toBe('Deleted c');
		expect(await texts()).toEqual(['a', 'b']);
	});

	it('refuses what is not the number of a task, changing nothing', async () => {
		await setTasks([task('a'), task('b')]);
		for (const run of [check, del]) {
			await expect(run('')).rejects.toThrow('Give the number of a task');
			await expect(run('x')).rejects.toThrow('Give the number of a task');
			await expect(run('1 2')).rejects.toThrow('Give the number of a task');
			await expect(run('-1')).rejects.toThrow('Give the number of a task');
			await expect(run('0')).rejects.toThrow('There is no task 0');
			await expect(run('3')).rejects.toThrow('There is no task 3');
		}
		expect(await texts()).toEqual(['a', 'b']);
	});

	it('run from the command line, by namespace or by their unique name', async () => {
		expect(await execute('/todo:new call mum', todo())).toEqual({
			kind: 'done',
			message: 'Added: call mum'
		});
		expect(await execute('/new call dad', todo())).toMatchObject({ message: 'Added: call dad' });
		expect(await execute('/check 1', todo())).toMatchObject({ message: 'Finished: call mum' });
		expect(await execute('/todo:del 1', todo())).toEqual({ kind: 'done', message: undefined });
		expect(lastToast().message).toBe('Deleted call dad');
		expect(await texts()).toEqual(['call mum']);
		expect(await execute('/todo', todo())).toMatchObject({
			kind: 'failed',
			message: expect.stringContaining('Did you mean /todo:check, /todo:clear, /todo:del')
		});
	});
});

describe('widgets that depend on others', () => {
	const widgets = [
		{ id: 'search', name: 'Search' },
		{ id: 'todo', name: 'To-do list', commands: [command('new')] },
		{ id: 'tip', name: 'Tip', requires: ['search'] },
		{ id: 'tip2', name: 'Tip 2', requires: ['tip'] },
		{ id: 'lost', name: 'Lost', requires: ['nowhere'] },
		{ id: 'loop-a', name: 'A', requires: ['loop-b'] },
		{ id: 'loop-b', name: 'B', requires: ['loop-a'] }
	];
	const active = () => widgets.filter((widget) => isActive(widget.id, widgets)).map((w) => w.id);

	afterEach(async () => {
		await setEnabled('search', true);
		await setEnabled('tip', true);
	});

	it('is on when it and all it requires are on', () => {
		expect(active()).toEqual(['search', 'todo', 'tip', 'tip2']);
	});

	it('goes off with what it requires, however far back, and keeps the rest', async () => {
		await setEnabled('search', false);
		expect(active()).toEqual(['todo']);
		await setEnabled('search', true);
		await setEnabled('tip', false);
		expect(active()).toEqual(['search', 'todo']);
	});

	it('lists what depends on a widget, with commands depending on the command line', () => {
		expect(dependents('search', widgets).map((w) => w.id)).toEqual(['todo', 'tip']);
		expect(dependents('tip', widgets).map((w) => w.id)).toEqual(['tip2']);
		expect(dependents('todo', widgets)).toEqual([]);
	});

	it('tells what each widget adds, needs and is needed for, to show on its page', () => {
		const info = (id: string, on: string[]) =>
			dependencyInfo(
				widgets.find((w) => w.id === id)!,
				widgets,
				(other) => on.includes(other)
			);
		expect(info('search', ['search'])).toMatchObject({
			commands: [],
			requires: [],
			neededBy: [
				{ name: 'To-do list', effect: 'commands' },
				{ name: 'Tip', effect: 'off' }
			]
		});
		expect(info('todo', ['search'])).toMatchObject({
			commands: [{ usage: '/todo:new', description: 'new' }],
			commandLine: { name: 'Search', on: true }
		});
		expect(info('todo', []).commandLine.on).toBe(false);
		expect(info('tip2', ['tip2']).requires).toEqual([{ name: 'Tip', on: false }]);
		expect(info('tip', ['search']).neededBy).toEqual([{ name: 'Tip 2', effect: 'off' }]);
	});

	it('gives a widget a page of its own only when there is something to show', () => {
		const info = (id: string) =>
			dependencyInfo(
				widgets.find((w) => w.id === id)!,
				widgets,
				() => true
			);
		expect(hasInfo(info('todo'))).toBe(true);
		expect(hasInfo(info('tip'))).toBe(true);
		expect(hasInfo(info('loop-a'))).toBe(true);
		expect(hasInfo(dependencyInfo({ id: 'x', name: 'X' }, [], () => true))).toBe(false);
	});

	it('refuses a widget that requires itself', () => {
		const list = createRegistry();
		list.add(
			defineWidget({
				id: 'me',
				name: 'Me',
				component: (() => new Promise(() => {})) as ComponentLoader,
				size: { minW: 2, maxW: 4, minH: 2, maxH: 4 },
				place: () => ({ x: 0, y: 0, w: 2, h: 2 }),
				order: 1,
				requires: ['me']
			})
		);
		expect(list.errors).toHaveLength(1);
	});

	it('marks the search box as the core widget that commands depend on', () => {
		expect(registry.widgets.find((w) => w.id === COMMANDLINE_WIDGET)).toMatchObject({ core: true });
	});
});

describe('more to-do list commands', () => {
	const { uncheck, star, edit, due, clear } = todoCommands;
	const task = (id: string, changes = {}) => ({
		id,
		text: id,
		done: false,
		important: false,
		...changes
	});
	const read = async () => await getTasks();

	beforeEach(async () => {
		localStorage.clear();
		await userConfig.save(structuredClone(defaultConfig));
		await setTasks([task('a'), task('b', { done: true }), task('c')]);
	});

	it('/todo:uncheck takes a finished task back', async () => {
		// Listed as a, c, b.
		expect(await uncheck('3')).toBe('Reopened: b');
		expect(await uncheck('1')).toBe('Not finished yet: a');
		expect((await read()).map((t) => t.done)).toEqual([false, false, false]);
	});

	it('/todo:star stars a task, and takes the star off again', async () => {
		expect(await star('2')).toBe('Starred: c');
		expect((await read()).find((t) => t.id === 'c')?.important).toBe(true);
		expect(await star('2')).toBe('Unstarred: c');
		expect((await read()).find((t) => t.id === 'c')?.important).toBe(false);
	});

	it('/todo:edit changes the text, keeping the rest', async () => {
		await edit('1  new   words');
		const [first] = await read();
		expect(first).toMatchObject({ id: 'a', text: 'new words', done: false });
		await expect(edit('1')).rejects.toThrow('Give the new text');
		await expect(edit('9 x')).rejects.toThrow('There is no task 9');
		await expect(edit(`1 ${'x'.repeat(201)}`)).rejects.toThrow('at most 200');
		await expect(edit('words only')).rejects.toThrow('Give the number');
	});

	it('/todo:due sets, changes and removes a due date', async () => {
		expect(await due('1 2030-05-17')).toBe('Due 2030-05-17: a');
		expect((await read())[0]?.due).toBe('2030-05-17');
		expect(await due('1 none')).toBe('No due date: a');
		expect((await read())[0]?.due).toBeUndefined();
		const today = parseDue('today')!;
		expect(await due('1 Today')).toBe(`Due ${today}: a`);
		for (const bad of ['1', '1 soon', '1 2030-02-30', '1 2030-5-1', '1 today please']) {
			await expect(due(bad)).rejects.toThrow('Give a day');
		}
	});

	it('numbers by the sort the widget is set to, so that a number is what is on screen', async () => {
		await widgetState(todoConfig).save({ sort: 'due' });
		await setTasks([
			task('a'),
			task('b', { due: '2026-02-01' }),
			task('c', { due: '2026-01-01' }),
			task('d', { done: true, due: '2025-01-01' })
		]);
		// Listed as c, b, a, then the finished d.
		expect(await star('1')).toBe('Starred: c');
		expect(await edit('2 later')).toBe('Changed to: later');
		expect(await check('3')).toBe('Finished: a');
		expect((await read()).map((t) => [t.id, t.text, t.important, t.done])).toEqual([
			['a', 'a', false, true],
			['b', 'later', false, false],
			['c', 'c', true, false],
			['d', 'd', false, true]
		]);
		await widgetState(todoConfig).save({ sort: 'manual' });
		// Now b, c, then the finished a and d.
		expect(await star('1')).toBe('Starred: later');
	});

	it('/todo:clear deletes the finished tasks, and only those', async () => {
		await expect(clear('x')).rejects.toThrow('no arguments');
		expect(await clear('')).toBeUndefined();
		expect(lastToast().message).toBe('Cleared 1 finished');
		expect((await read()).map((t) => t.id)).toEqual(['a', 'c']);
		expect(await clear('')).toBe('No finished tasks');
	});

	it('works out due dates', () => {
		const now = new Date(2026, 11, 31);
		expect(parseDue('today', now)).toBe('2026-12-31');
		expect(parseDue(' Tomorrow ', now)).toBe('2027-01-01');
		expect(parseDue('2028-02-29')).toBe('2028-02-29');
		expect(parseDue('2027-02-29')).toBeUndefined();
		expect(parseDue('none')).toBeNull();
		expect(parseDue('')).toBeUndefined();
	});
});

describe('bookmark commands', () => {
	const { add: addBookmark, del: delBookmark, open } = bookmarkCommands;
	const labels = () =>
		widgetState(bookmarksConfig).value.cards.flatMap((card) => card.bookmarks.map((b) => b.label));

	const defaultCount = bookmarksConfig.defaults.cards.reduce(
		(count, card) => count + card.bookmarks.length,
		0
	);

	beforeEach(async () => {
		localStorage.clear();
		await userConfig.save(structuredClone(defaultConfig));
		vi.mocked(openUrl).mockClear();
	});

	it('/bookmarks:add adds one at the end, naming it from the address if no name is given', async () => {
		expect(await addBookmark('example.com')).toBe('Added: example');
		expect(await addBookmark('https://a.test/x  My  site')).toBe('Added: My site');
		expect(labels().slice(-2)).toEqual(['example', 'My site']);
		const last = inOrder(widgetState(bookmarksConfig).value.cards).at(-1)!.bookmark;
		expect(last).toMatchObject({ label: 'My site', url: 'https://a.test/x' });
	});

	it('/bookmarks:add refuses what is not an address', async () => {
		await expect(addBookmark('')).rejects.toThrow('/bookmarks:add <url> [name]');
		await expect(addBookmark('javascript:alert(1)')).rejects.toThrow();
		await expect(addBookmark('http:// broken')).rejects.toThrow('Must be a valid URL');
		expect(labels()).toHaveLength(defaultCount);
	});

	it('/bookmarks:open goes to a bookmark by its name or the start of it', async () => {
		await open('GITHUB');
		expect(openUrl).toHaveBeenLastCalledWith('https://github.com');
		await open('goo');
		expect(openUrl).toHaveBeenLastCalledWith('https://www.google.com');
	});

	it('does not guess among several, or for none, and does not open what is not a web address', async () => {
		await expect(open('m')).rejects.toThrow('Which one: maps, mega, mdn, mail?');
		await expect(open('zzz')).rejects.toThrow('No bookmark called zzz');
		await expect(open('  ')).rejects.toThrow('/bookmarks:open <name>');
		const cards = widgetState(bookmarksConfig).copy().cards;
		cards[0]!.bookmarks[0]!.url = 'javascript:alert(1)';
		await widgetState(bookmarksConfig).save({ cards });
		await expect(open('google')).rejects.toThrow('not a web address');
		expect(openUrl).not.toHaveBeenCalled();
	});

	it('/bookmarks:del deletes the one named', async () => {
		expect(await delBookmark('figma')).toBeUndefined();
		expect(lastToast().message).toBe('Deleted figma');
		expect(labels()).not.toContain('figma');
		await expect(delBookmark('figma')).rejects.toThrow('No bookmark called figma');
		await expect(delBookmark('g')).rejects.toThrow('Which one');
	});

	it('shares the name del with the to-do list, so that the namespace is needed', async () => {
		const all = collectCommands(registry.widgets).commands;
		expect(await execute('/del figma', all)).toMatchObject({
			kind: 'failed',
			message: '/del is in several widgets: use /bookmarks:del, /todo:del'
		});
		expect(await execute('/bookmarks:del figma', all)).toEqual({
			kind: 'done',
			message: undefined
		});
	});
});

describe('one code for the widget and the commands', () => {
	const task = (id: string, changes = {}) => ({
		id,
		text: id,
		done: false,
		important: false,
		...changes
	});
	const read = async () => (await getTasks()).map((t) => t.id);
	const texts = async () => (await getTasks()).map((t) => t.text);

	beforeEach(async () => {
		localStorage.clear();
		toasts.mockClear();
		vi.mocked(toast.error).mockClear();
		await userConfig.save(structuredClone(defaultConfig));
		await setTasks([task('a'), task('b'), task('c'), task('d', { done: true })]);
	});

	it('deleting offers Undo the same way from a command and from the widget', async () => {
		// What the widget's own button calls.
		await todoActions.remove('b');
		const fromWidget = lastToast();
		expect(fromWidget).toMatchObject({ message: 'Deleted b', undo: { label: 'Undo' } });
		await fromWidget.undo.onClick();
		expect(await read()).toEqual(['a', 'b', 'c', 'd']);

		// What /todo:del calls.
		await execute('/todo:del 2', collectCommands(registry.widgets).commands);
		const fromCommand = lastToast();
		expect(fromCommand).toMatchObject({ message: 'Deleted b', undo: { label: 'Undo' } });
		expect(await read()).toEqual(['a', 'c', 'd']);
		await fromCommand.undo.onClick();
		expect(await read()).toEqual(['a', 'b', 'c', 'd']);
	});

	it('shows one message for a command that deletes, not two', async () => {
		const outcome = await execute('/todo:del 1', collectCommands(registry.widgets).commands);
		expect(outcome).toEqual({ kind: 'done', message: undefined });
		expect(toasts).toHaveBeenCalledTimes(1);
	});

	it('puts a task back where it was, even after other changes, and several at once', async () => {
		await todoActions.clearFinished();
		await todoActions.add('e');
		await todoActions.remove('a');
		expect(await texts()).toEqual(['b', 'c', 'e']);
		// Taking back the first delete (the finished one) leaves the later changes alone.
		const [clear] = (toasts.mock.calls as unknown as Shown[]).filter(
			([message]) => message === 'Cleared 1 finished'
		);
		await clear![1].action.onClick();
		expect(await texts()).toEqual(['b', 'c', 'e', 'd']);
		await lastToast().undo.onClick();
		expect(await texts()).toEqual(['a', 'b', 'c', 'e', 'd']);
		// A second Undo does not duplicate anything.
		await lastToast().undo.onClick();
		expect(await texts()).toEqual(['a', 'b', 'c', 'e', 'd']);
	});

	it('clearing finished tasks says nothing, and changes nothing, when there are none', async () => {
		await todoActions.clearFinished();
		toasts.mockClear();
		expect(await todoActions.clearFinished()).toBe(0);
		expect(toasts).not.toHaveBeenCalled();
		expect(await read()).toEqual(['a', 'b', 'c']);
	});

	it('deleting what is not there does nothing', async () => {
		expect(await todoActions.remove('zzz')).toBeNull();
		expect(toasts).not.toHaveBeenCalled();
	});

	it('does one change at a time, so that quick ones from both sides all count', async () => {
		await Promise.all([
			todoActions.add('e'),
			todoActions.update('a', { important: true }),
			execute('/todo:new f', collectCommands(registry.widgets).commands),
			todoActions.remove('b')
		]);
		const tasks = await getTasks();
		expect(tasks.map((t) => t.text)).toEqual(['a', 'c', 'd', 'e', 'f']);
		expect(tasks[0]?.important).toBe(true);
	});

	it('tells the widget of every change, and takes one back that cannot be stored', async () => {
		const seen: string[][] = [];
		const stop = watchTasks((tasks) => seen.push(tasks.map((t) => t.id)));
		await todoActions.update('a', { done: true });
		expect(seen).toEqual([['a', 'b', 'c', 'd']]);

		const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('full');
		});
		seen.length = 0;
		await expect(todoActions.add('x')).rejects.toThrow('Could not save');
		// Shown at once, then taken back.
		expect(seen).toEqual([
			['a', 'b', 'c', 'd', seen[0]![4]!],
			['a', 'b', 'c', 'd']
		]);
		set.mockRestore();
		expect(await read()).toEqual(['a', 'b', 'c', 'd']);
		// And what follows is not held up by it.
		await todoActions.add('y');
		expect((await read()).length).toBe(5);
		stop();
	});

	it('a command reports a failure to save as its own error, with no message of its own', async () => {
		const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('full');
		});
		expect(await execute('/todo:new x', collectCommands(registry.widgets).commands)).toEqual({
			kind: 'failed',
			message: 'Could not save. The list may be full: clear some finished tasks.'
		});
		set.mockRestore();
	});

	it('does the same for bookmarks, whichever way a bookmark is deleted', async () => {
		const labels = () =>
			widgetState(bookmarksConfig).value.cards.flatMap((c) => c.bookmarks.map((b) => b.label));
		const all = labels();
		const gone = await bookmarkActions.remove('2:5');
		expect(gone?.label).toBe('figma');
		expect(lastToast()).toMatchObject({ message: 'Deleted figma', undo: { label: 'Undo' } });
		await lastToast().undo.onClick();
		expect(labels()).toEqual(all);

		await execute('/bookmarks:del figma', collectCommands(registry.widgets).commands);
		expect(lastToast()).toMatchObject({ message: 'Deleted figma', undo: { label: 'Undo' } });
		expect(labels()).not.toContain('figma');
		await lastToast().undo.onClick();
		expect(labels()).toEqual(all);
		expect(await bookmarkActions.remove('9:9')).toBeNull();
	});

	it('moves and edits bookmarks one at a time too', async () => {
		await Promise.all([
			bookmarkActions.add({ label: 'one', url: 'https://one.test' }),
			bookmarkActions.add({ label: 'two', url: 'https://two.test' }),
			bookmarkActions.edit('0:0', { label: 'search', url: 'https://www.google.com' })
		]);
		const cards = widgetState(bookmarksConfig).value.cards;
		const labels = cards.flatMap((c) => c.bookmarks.map((b) => b.label));
		expect(labels).toContain('search');
		expect(labels.slice(-2)).toEqual(['one', 'two']);
		const order = inOrder(cards).map((entry) => entry.id);
		await bookmarkActions.move([...order].reverse());
		expect(inOrder(widgetState(bookmarksConfig).value.cards).map((e) => e.id)).toEqual(
			[...order].reverse()
		);
	});
});
