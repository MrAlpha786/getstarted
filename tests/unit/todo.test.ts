import { describe, expect, it } from 'vitest';
import { addTask, dueText, readTasks, reorder, showTasks, type Task } from '@/widgets/todo/list';

const task = (id: string, done = false): Task => ({ id, text: id, done, important: false });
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
