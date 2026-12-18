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

export function showTasks(tasks: Task[], filter: Filter, doneLast: boolean) {
	const shown = tasks.filter((task) => filter === 'all' || task.done === (filter === 'done'));
	return doneLast ? shown.sort((a, b) => Number(a.done) - Number(b.done)) : shown;
}

/** Puts the tasks named into this order, in the places they held. Others do not move. */
export function reorder(tasks: Task[], ids: string[]) {
	const moved = ids.flatMap((id) => tasks.find((task) => task.id === id) ?? []);
	const places = new Set(ids);
	let next = 0;
	return tasks.map((task) => (places.has(task.id) ? moved[next++]! : task));
}

const day = (date: Date) =>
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
