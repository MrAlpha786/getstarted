import { z } from '@/core/zod';

export const taskSchema = z.object({
	id: z.string().min(1),
	text: z.string().min(1),
	done: z.boolean().catch(false),
	important: z.boolean().catch(false),
	/** A day, as `2026-01-31`. */
	due: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/)
		.optional()
		.catch(undefined)
});

export type Task = z.infer<typeof taskSchema>;
export type Filter = 'all' | 'open' | 'done';

/** How the list is ordered: as the user arranged it, or by due date. */
export const sorts = [
	{ id: 'manual', name: 'My own order' },
	{ id: 'due', name: 'Due date' }
] as const;
export type Sort = (typeof sorts)[number]['id'];

export const LONGEST = 200;

/** Keeps every task that can be read, from storage or from a file. */
export function readTasks(value: unknown): Task[] {
	const seen = new Set<string>();
	return (Array.isArray(value) ? (value as unknown[]) : []).flatMap((item) => {
		const task = taskSchema.safeParse(item);
		if (!task.success || seen.has(task.data.id)) return [];
		seen.add(task.data.id);
		return [task.data];
	});
}

export function addTask(tasks: Task[], text: string, atTop: boolean) {
	const trimmed = text.trim().slice(0, LONGEST);
	if (!trimmed) return tasks;
	// Short, as synced storage is small.
	const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
	const task: Task = { id, text: trimmed, done: false, important: false };
	return atTop ? [task, ...tasks] : [...tasks, task];
}

export const changeTask = (tasks: Task[], id: string, changes: Partial<Task>) =>
	tasks.map((task) => (task.id === id ? { ...task, ...changes } : task));

/**
 * By due date, the soonest first, and those without one last. Tasks due the same day, and those
 * with no date, stay in the order they were in.
 */
const byDue = (tasks: Task[]) =>
	[...tasks].sort((a, b) => (a.due ?? '\uffff').localeCompare(b.due ?? '\uffff'));

export function showTasks(tasks: Task[], filter: Filter, doneLast: boolean, sort: Sort = 'manual') {
	const shown = tasks.filter((task) => filter === 'all' || task.done === (filter === 'done'));
	const ordered = sort === 'due' ? byDue(shown) : shown;
	return doneLast ? ordered.sort((a, b) => Number(a.done) - Number(b.done)) : ordered;
}

/**
 * The tasks as the widget lists them, whichever filter is on: a task's place here, counted from 1,
 * is its number, which the widget shows and the commands take.
 */
export const numbered = (tasks: Task[], doneLast: boolean, sort: Sort = 'manual') =>
	showTasks(tasks, 'all', doneLast, sort);

/** Puts the tasks named into this order, in the places they held. Others do not move. */
export function reorder(tasks: Task[], ids: string[]) {
	const moved = ids.flatMap((id) => tasks.find((task) => task.id === id) ?? []);
	const places = new Set(ids);
	let next = 0;
	return tasks.map((task) => (places.has(task.id) ? moved[next++]! : task));
}

export const day = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function dueText(due: string, now = new Date()) {
	const near = (days: number) =>
		day(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
	const late = due < near(0);
	if (due === near(0)) return { text: 'Today', late };
	if (due === near(1)) return { text: 'Tomorrow', late };
	if (due === near(-1)) return { text: 'Yesterday', late };
	const [year, month, date] = due.split('-').map(Number);
	const text = new Date(year!, month! - 1, date).toLocaleDateString(undefined, {
		day: 'numeric',
		month: 'short',
		year: year === now.getFullYear() ? undefined : 'numeric'
	});
	return { text, late };
}

/**
 * A due date as typed in a command: `today`, `tomorrow`, a day such as `2026-01-31`, or `none` to
 * take it away (returned as null). Returns undefined for anything else, as does a day that does
 * not exist, such as `2026-02-30`.
 */
export function parseDue(text: string, now = new Date()): string | null | undefined {
	const word = text.trim().toLowerCase();
	if (word === 'none') return null;
	if (word === 'today' || word === 'tomorrow') {
		return day(
			new Date(now.getFullYear(), now.getMonth(), now.getDate() + (word === 'today' ? 0 : 1))
		);
	}
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(word);
	if (!match) return undefined;
	const [year, month, date] = match.slice(1).map(Number) as [number, number, number];
	const real = new Date(year, month - 1, date);
	return real.getFullYear() === year && real.getMonth() === month - 1 && real.getDate() === date
		? word
		: undefined;
}
