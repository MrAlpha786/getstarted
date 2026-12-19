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
import { isTodo, newNote } from '@/widgets/productivity/list';
import { collectCommands, execute, resolve } from '@/features/commandline/commands';
import { COMMANDLINE_WIDGET, usage, type Command } from '@/features/commandline/define';
import { searchCommands } from '@/features/commandline/fuzzy';
import { parseInput } from '@/features/commandline/parse';
import { complete, suggest } from '@/features/commandline/suggest';
import { defineWidget, type ComponentLoader } from '@/features/grid/define';
import { dependencyInfo, dependents, hasInfo } from '@/features/grid/dependencies';
import { isActive, setEnabled } from '@/features/grid/enabled.svelte';
import { createRegistry } from '@/features/grid/registry';
import * as actions from '@/widgets/productivity/actions';
import { getNotes, setNotes, watchNotes } from '@/widgets/productivity/store';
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
			message: '/del is in several widgets: use /bookmarks:del, /productivity:del'
		});
		expect(await execute('/bookmarks:del figma', all)).toEqual({
			kind: 'done',
			message: undefined
		});
	});
});

describe('one code for the app and the commands', () => {
	const item = (id: string, done = false) => ({ id, text: id, done });
	const commands = () => collectCommands(registry.widgets).commands;
	/** The items of the To-do checklist. */
	const todo = async () => (await getNotes()).find(isTodo)?.items ?? [];
	const names = async () => (await todo()).map((entry) => entry.text);

	beforeEach(async () => {
		localStorage.clear();
		toasts.mockClear();
		vi.mocked(toast.error).mockClear();
		await userConfig.save(structuredClone(defaultConfig));
		await setNotes([
			{
				...newNote('list', 'To-do'),
				id: 'list',
				items: [item('a'), item('b'), item('c'), item('d', true)]
			},
			{ ...newNote('text', 'Ideas'), id: 'ideas' }
		]);
	});

	it('deleting offers Undo the same way from a command and from the app', async () => {
		// What the app's own button calls.
		await actions.removeItems(
			'list',
			(entry) => entry.id === 'b',
			([gone]) => `Deleted ${gone!.text}`
		);
		const fromApp = lastToast();
		expect(fromApp).toMatchObject({ message: 'Deleted b', undo: { label: 'Undo' } });
		await fromApp.undo.onClick();
		expect(await names()).toEqual(['a', 'b', 'c', 'd']);

		// What /productivity:del calls.
		await execute('/productivity:del 2', commands());
		const fromCommand = lastToast();
		expect(fromCommand).toMatchObject({ message: 'Deleted b', undo: { label: 'Undo' } });
		expect(await names()).toEqual(['a', 'c', 'd']);
		await fromCommand.undo.onClick();
		expect(await names()).toEqual(['a', 'b', 'c', 'd']);
	});

	it('are offered under the widget’s name, and run by namespace or by their unique name', async () => {
		const found = commands().filter((command) => command.namespace === 'productivity');
		expect(found.map((command) => command.id)).toEqual([
			'productivity:todo',
			'productivity:note',
			'productivity:check',
			'productivity:uncheck',
			'productivity:del',
			'productivity:clear'
		]);
		expect(collectCommands(registry.widgets).errors).toEqual([]);
		expect(await execute('/productivity:todo call mum', commands())).toEqual({
			kind: 'done',
			message: 'Added: call mum'
		});
		expect(await execute('/todo call dad', commands())).toMatchObject({
			message: 'Added: call dad'
		});
		expect(await execute('/check 5', commands())).toMatchObject({ message: 'Finished: call mum' });
		expect(await execute('/productivity', commands())).toMatchObject({ kind: 'failed' });
		expect(await names()).toEqual(['a', 'b', 'c', 'd', 'call mum', 'call dad']);
	});

	it('deleting a note offers Undo, and puts it back where it was', async () => {
		await actions.remove('list');
		expect((await getNotes()).map((note) => note.id)).toEqual(['ideas']);
		expect(lastToast()).toMatchObject({ message: 'Deleted To-do' });
		await lastToast().undo.onClick();
		expect((await getNotes()).map((note) => note.id)).toEqual(['list', 'ideas']);
		// A second Undo does not duplicate anything.
		await lastToast().undo.onClick();
		expect(await getNotes()).toHaveLength(2);
		expect(await actions.remove('zzz')).toBeNull();
	});

	it('shows one message for a command that deletes, not two', async () => {
		const outcome = await execute('/productivity:del 1', commands());
		expect(outcome).toEqual({ kind: 'done', message: undefined });
		expect(toasts).toHaveBeenCalledTimes(1);
	});

	it('puts items back where they were, even after other changes', async () => {
		await actions.clearTicked('list');
		await actions.addItem('list', 'e');
		await execute('/productivity:del 1', commands());
		expect(await names()).toEqual(['b', 'c', 'e']);
		const [clear] = (toasts.mock.calls as unknown as Shown[]).filter(
			([message]) => message === 'Cleared 1 finished'
		);
		await clear![1].action.onClick();
		expect(await names()).toEqual(['b', 'c', 'e', 'd']);
		await lastToast().undo.onClick();
		expect(await names()).toEqual(['a', 'b', 'c', 'e', 'd']);
	});

	it('clearing finished items says nothing, and changes nothing, when there are none', async () => {
		await actions.clearTicked('list');
		toasts.mockClear();
		expect(await actions.clearTicked('list')).toBe(0);
		expect(toasts).not.toHaveBeenCalled();
		expect(await names()).toEqual(['a', 'b', 'c']);
	});

	it('does one change at a time, so that quick ones from both sides all count', async () => {
		await Promise.all([
			actions.addItem('list', 'e'),
			actions.update('ideas', { pinned: true }),
			execute('/productivity:todo f', commands()),
			actions.removeItems(
				'list',
				(entry) => entry.id === 'b',
				() => 'gone'
			)
		]);
		expect(await names()).toEqual(['a', 'c', 'd', 'e', 'f']);
		expect((await getNotes()).find((note) => note.id === 'ideas')?.pinned).toBe(true);
	});

	it('tells the app of every change, and takes one back that cannot be stored', async () => {
		const seen: number[] = [];
		const stop = watchNotes((notes) => seen.push(notes.length));
		await actions.create('text', 'x');
		expect(seen).toEqual([3]);

		const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('full');
		});
		seen.length = 0;
		await expect(actions.create('text', 'y')).rejects.toThrow('Could not save');
		// Shown at once, then taken back.
		expect(seen).toEqual([4, 3]);
		set.mockRestore();
		expect(await getNotes()).toHaveLength(3);
		// And what follows is not held up by it.
		await actions.create('text', 'z');
		expect(await getNotes()).toHaveLength(4);
		stop();
	});

	it('a command reports a failure to save as its own error, with no message of its own', async () => {
		const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('full');
		});
		expect(await execute('/productivity:todo x', commands())).toEqual({
			kind: 'failed',
			message: 'Could not save. There may be too much: delete some notes.'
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
