import { beforeEach, describe, expect, it, vi } from 'vitest';
import { upgradeConfig } from '@/core/migrations';
import { importFiles } from '@/core/widget-files';
import * as commands from '@/widgets/productivity/commands';
import config from '@/widgets/productivity/config';
import {
	arranged,
	findNotes,
	newNote,
	progress,
	readNotes,
	summary,
	titleOf,
	when,
	type Note
} from '@/widgets/productivity/list';
import { getNotes, setNotes } from '@/widgets/productivity/store';

vi.mock('svelte-sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }) }));

const note = (id: string, changes: Partial<Note> = {}): Note => ({
	...newNote('text', id, 0),
	id,
	...changes
});
const ids = (notes: Note[]) => notes.map((n) => n.id);

describe('notes', () => {
	it('keeps for each kind only what it uses, and what can be read', () => {
		const [text, list] = readNotes([
			{ id: 'a', kind: 'text', title: 'a', body: 'hello', items: [{ id: 'x', text: 'x' }] },
			{
				id: 'b',
				kind: 'list',
				title: 'b',
				body: 'no',
				items: [{ id: 'x', text: 'x', done: true }]
			},
			{ id: 'a', title: 'again' },
			{ title: 'no id' },
			5
		]);
		expect(text).toMatchObject({ body: 'hello', items: [] });
		expect(list).toMatchObject({ body: '', items: [{ id: 'x', text: 'x', done: true }] });
		expect(readNotes('nonsense')).toEqual([]);
		expect(readNotes([{ id: 'c', title: 'c', pinned: 'yes', updated: 'then' }])).toMatchObject([
			{ kind: 'text', pinned: false, updated: 0 }
		]);
	});

	it('puts the pinned first, then the latest changed', () => {
		const list = [
			note('a', { updated: 1 }),
			note('b', { updated: 3 }),
			note('c', { pinned: true })
		];
		expect(ids(arranged(list))).toEqual(['c', 'b', 'a']);
	});

	it('finds notes by every word, in the title, the text or the items', () => {
		const list = [
			note('a', { title: 'Trip', body: 'Lisbon in May' }),
			{
				...newNote('list', 'Chores', 0),
				id: 'b',
				items: [{ id: 'x', text: 'Buy MILK', done: false }]
			}
		];
		expect(ids(findNotes(list, 'lisbon may'))).toEqual(['a']);
		expect(ids(findNotes(list, 'milk'))).toEqual(['b']);
		expect(ids(findNotes(list, 'milk lisbon'))).toEqual([]);
		expect(ids(findNotes(list, '  '))).toHaveLength(2);
	});

	it('says how far a checklist is, and shows the start of a text', () => {
		const items = [
			{ id: '1', text: 'a', done: true },
			{ id: '2', text: 'b', done: false }
		];
		const list = { ...newNote('list', '', 0), items };
		expect(progress(list)).toEqual({ done: 1, total: 2 });
		expect(summary(list)).toBe('1 of 2 done');
		expect(summary({ ...list, items: [] })).toBe('Empty checklist');
		expect(summary({ ...list, items: items.map((i) => ({ ...i, done: true })) })).toBe(
			'All 2 done'
		);
		expect(summary(note('t', { body: ' one\n\n two ' }))).toBe('one two');
		expect(summary(note('t'))).toBe('No text');
		expect(titleOf(note('t', { title: ' ' }))).toBe('New note');
		expect(titleOf(list)).toBe('New checklist');
	});

	it('names a time as the time today, else the day', () => {
		const now = new Date(2026, 0, 15, 12);
		expect(when(new Date(2026, 0, 14, 9).getTime(), now)).toBe('Yesterday');
		expect(when(new Date(2025, 5, 1).getTime(), now)).toContain('2025');
		expect(when(new Date(2026, 0, 15, 9, 5).getTime(), now)).toMatch(/9:05/);
		expect(when(0, now)).toBe('');
	});

	it('reads the settings, with a title that falls back', () => {
		expect(config.read!({ title: 'Jobs', sort: 'due' }).config).toEqual({ title: 'Jobs' });
		expect(config.read!({ title: 5 }).config).toEqual({ title: 'Notes' });
	});
});

describe('what the to-do list left', () => {
	beforeEach(() => localStorage.clear());

	it('is read as notes until something is saved: tasks as a checklist, the text as a note', async () => {
		localStorage.setItem(
			'todoList',
			JSON.stringify([
				{ id: 'a', text: 'milk', done: true },
				{ id: 'b', text: 'eggs' }
			])
		);
		localStorage.setItem('todoNotes', JSON.stringify('call the plumber'));
		expect(await getNotes()).toMatchObject([
			{
				kind: 'list',
				title: 'To-do',
				items: [
					{ id: 'a', text: 'milk', done: true },
					{ id: 'b', text: 'eggs', done: false }
				]
			},
			{ kind: 'text', title: 'Notes', body: 'call the plumber' }
		]);
		await setNotes([]);
		expect(await getNotes()).toEqual([]);
	});

	it('turns the flat notes of an earlier build into checklists under their headings', () => {
		const flat = [
			{ id: '1', kind: 'heading', text: 'Home' },
			{ id: '2', kind: 'check', text: 'milk', done: true },
			{ id: '3', kind: 'check', text: 'eggs' },
			{ id: '4', kind: 'text', text: 'Plumber', body: 'Monday' },
			{ id: '5', kind: 'check', text: 'late' }
		];
		expect(readNotes(flat)).toMatchObject([
			{ kind: 'list', title: 'Home', items: [{ text: 'milk' }, { text: 'eggs' }] },
			{ kind: 'text', title: 'Plumber', body: 'Monday' },
			{ kind: 'list', title: 'To-do', items: [{ text: 'late' }] }
		]);
	});

	it('is imported from an old export, as a list or as tasks with a text', async () => {
		await importFiles({ todo: [{ id: 'a', text: 'milk' }] });
		expect(await getNotes()).toMatchObject([{ kind: 'list', items: [{ text: 'milk' }] }]);
		await importFiles({ todo: { tasks: [{ id: 'b', text: 'eggs' }], notes: 'hi' } });
		expect(await getNotes()).toMatchObject([
			{ kind: 'list', items: [{ text: 'eggs' }] },
			{ kind: 'text', body: 'hi' }
		]);
		// And what is exported can be imported again.
		await importFiles({ productivity: await config.file!.get() });
		expect(await getNotes()).toHaveLength(2);
	});

	it('moves the settings and place to the new name', () => {
		const old = {
			version: '0.3.0',
			migrationId: 30261218,
			widgets: {
				todo: { layout: { landscape: { x: 1, y: 2, w: 3, h: 4 } }, config: { title: 'Jobs' } }
			}
		};
		const { config: settings } = upgradeConfig(old, '1.0.0')!;
		expect(settings.widgets).not.toHaveProperty('todo');
		expect(settings.widgets.productivity).toMatchObject({
			layout: { landscape: { x: 1, y: 2, w: 3, h: 4 } },
			config: { title: 'Jobs' }
		});
	});
});

describe('the productivity commands', () => {
	beforeEach(() => localStorage.clear());
	const todo = async () => (await getNotes()).find((n) => n.title === 'To-do');

	it('add to the To-do checklist, starting it if there is none', async () => {
		expect(await commands.add('  buy milk ')).toBe('Added: buy milk');
		await commands.add('walk');
		expect((await todo())?.items.map((i) => i.text)).toEqual(['buy milk', 'walk']);
		expect(await getNotes()).toHaveLength(1);
		await expect(commands.add('  ')).rejects.toThrow('/productivity:todo <text>');
		await expect(commands.add('x'.repeat(501))).rejects.toThrow('at most 500');
	});

	it('check, uncheck and delete an item by its number', async () => {
		await commands.add('a');
		await commands.add('b');
		expect(await commands.check('2')).toBe('Finished: b');
		expect(await commands.check('2')).toBe('Already finished: b');
		expect((await todo())?.items.map((i) => i.done)).toEqual([false, true]);
		expect(await commands.uncheck('2')).toBe('Reopened: b');
		expect(await commands.uncheck('2')).toBe('Not finished yet: b');
		await commands.del('1');
		expect((await todo())?.items.map((i) => i.text)).toEqual(['b']);
		await expect(commands.check('4')).rejects.toThrow('There is no task 4');
		await expect(commands.check('milk')).rejects.toThrow('Give the number of a task');
	});

	it('clear deletes the finished items, and only those', async () => {
		expect(await commands.clear('')).toBe('No finished tasks in To-do');
		await commands.add('a');
		await commands.add('b');
		await commands.check('1');
		await commands.clear('');
		expect((await todo())?.items.map((i) => i.text)).toEqual(['b']);
		await expect(commands.clear('x')).rejects.toThrow('takes no arguments');
	});

	it('add a note, with the title and nothing else yet', async () => {
		expect(await commands.note(' ideas ')).toBe('Added note: ideas');
		expect(await getNotes()).toMatchObject([{ kind: 'text', title: 'ideas', body: '' }]);
		await expect(commands.note(' ')).rejects.toThrow('/productivity:note <title>');
	});
});
