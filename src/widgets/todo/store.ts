import { createQueue } from '@/core/queue';
import { storedValue } from '@/platform/storage';
import { readTasks, type Task } from './list';

/*
 * The tasks are synced by themselves, apart from the settings: browsers allow about 8 KB for one
 * value, and a long list must not stop the settings from being saved.
 */
const stored = storedValue<Task[]>('todoList');
const listeners = new Set<(tasks: Task[]) => void>();
let watching = false;
/** Changes wait for the one before, whether it came from the widget or from a command. */
const queue = createQueue();

const tell = (tasks: Task[]) => listeners.forEach((listener) => listener(tasks));

export const getTasks = async () => readTasks(await stored.get());

/** Rejects, changing nothing, if the browser refuses to store them. */
export const setTasks = (value: unknown) =>
	queue(async () => {
		const tasks = readTasks(value);
		await stored.set(tasks);
		tell(tasks);
	});

/**
 * Changes the list one step at a time, each starting from what the last one saved. The change is
 * shown at once and taken back if it cannot be stored, when this rejects. Resolves to the list as
 * it was and as it is.
 */
export const changeTasks = (change: (tasks: Task[]) => Task[]) =>
	queue(async () => {
		const before = await getTasks();
		const after = readTasks(change(before));
		tell(after);
		try {
			await stored.set(after);
		} catch (error) {
			tell(before);
			throw error;
		}
		return { before, after };
	});

/** Calls back on every change, here or in another tab, until the returned function is called. */
export function watchTasks(listener: (tasks: Task[]) => void) {
	if (!watching) {
		watching = true;
		stored.watch((value) => tell(readTasks(value)));
	}
	listeners.add(listener);
	return () => void listeners.delete(listener);
}
