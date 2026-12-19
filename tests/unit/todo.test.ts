import { describe, expect, it } from 'vitest';
import {
	addTask,
	dueText,
	numbered,
	readTasks,
	reorder,
	showTasks,
	type Task
} from '@/widgets/todo/list';
import todoConfig from '@/widgets/todo/config';

const task = (id: string, done = false, due?: string): Task => ({
	id,
	text: id,
	done,
	important: false,
	due
});
const ids = (list: Task[]) => list.map((t) => t.id);

describe('to-do list', () => {
	it('adds at either end, and not an empty task', () => {
		const list = [task('a')];
		expect(addTask(list, '  b ', false).at(-1)?.text).toBe('b');
		expect(addTask(list, 'b', true)[0]?.text).toBe('b');
		expect(addTask(list, '   ', true)).toBe(list);
	});

	it('keeps what it can read of a stored list', () => {
		const stored = [
			task('a'),
			{ id: 'a', text: 'again' },
			{ text: 'no id' },
			5,
			{ id: 'b', text: 'b', due: 'soon' }
		];
		expect(readTasks(stored)).toEqual([task('a'), task('b')]);
		expect(readTasks('nonsense')).toEqual([]);
	});

	it('filters, and can put the finished ones last', () => {
		const list = [task('a', true), task('b'), task('c')];
		expect(ids(showTasks(list, 'all', true))).toEqual(['b', 'c', 'a']);
		expect(ids(showTasks(list, 'all', false))).toEqual(['a', 'b', 'c']);
		expect(ids(showTasks(list, 'done', false))).toEqual(['a']);
	});

	it('sorts by due date: the soonest first, no date last, ties as they were', () => {
		const list = [
			task('a'),
			task('b', false, '2026-03-01'),
			task('c', false, '2025-12-31'),
			task('d', false, '2026-03-01'),
			task('e')
		];
		expect(ids(showTasks(list, 'all', false, 'due'))).toEqual(['c', 'b', 'd', 'a', 'e']);
		expect(ids(showTasks(list, 'all', false, 'manual'))).toEqual(['a', 'b', 'c', 'd', 'e']);
		// The list itself is not rearranged.
		expect(ids(list)).toEqual(['a', 'b', 'c', 'd', 'e']);
	});

	it('sorts by due date and puts the finished ones last, each group by date', () => {
		const list = [
			task('a', true, '2025-01-01'),
			task('b', false, '2026-05-05'),
			task('c', true),
			task('d', false, '2026-01-01')
		];
		expect(ids(showTasks(list, 'all', true, 'due'))).toEqual(['d', 'b', 'a', 'c']);
		expect(ids(showTasks(list, 'all', false, 'due'))).toEqual(['a', 'd', 'b', 'c']);
		expect(ids(showTasks(list, 'open', true, 'due'))).toEqual(['d', 'b']);
	});

	it('numbers the tasks as they are listed, so that the sort shows in the numbers', () => {
		const list = [task('a'), task('b', false, '2026-01-01'), task('c', true, '2025-01-01')];
		expect(ids(numbered(list, true))).toEqual(['a', 'b', 'c']);
		expect(ids(numbered(list, true, 'due'))).toEqual(['b', 'a', 'c']);
		expect(ids(numbered(list, false, 'due'))).toEqual(['c', 'b', 'a']);
	});

	it('reads settings saved before there was a sort as the user’s own order', () => {
		const { config } = todoConfig.read!({ title: 'To do', addAtTop: true, doneLast: false });
		expect(config).toEqual({ title: 'To do', addAtTop: true, doneLast: false, sort: 'manual' });
		expect(todoConfig.read!({ sort: 'nonsense' }).config).toMatchObject({ sort: 'manual' });
		expect(todoConfig.defaults.sort).toBe('manual');
		expect(todoConfig.read!({ sort: 'due' }).config).toMatchObject({ sort: 'due' });
	});

	it('reorders the shown tasks without moving the hidden ones', () => {
		const list = [task('a'), task('x', true), task('b')];
		expect(ids(reorder(list, ['b', 'a']))).toEqual(['b', 'x', 'a']);
	});

	it('names near days, and marks past ones as late', () => {
		const now = new Date(2026, 0, 15);
		expect(dueText('2026-01-15', now)).toEqual({ text: 'Today', late: false });
		expect(dueText('2026-01-16', now)).toEqual({ text: 'Tomorrow', late: false });
		expect(dueText('2026-01-14', now)).toEqual({ text: 'Yesterday', late: true });
		expect(dueText('2025-12-01', now).late).toBe(true);
	});
});
