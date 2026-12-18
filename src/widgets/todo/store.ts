import { storedValue } from '@/platform/storage';
import { readTasks, type Task } from './list';

/*
 * The tasks are synced by themselves, apart from the settings: browsers allow about 8 KB for one
 * value, and a long list must not stop the settings from being saved.
 */
const stored = storedValue<Task[]>('todoList');
const listeners = new Set<(tasks: Task[]) => void>();
let watching = false;

const tell = (tasks: Task[]) => listeners.forEach((listener) => listener(tasks));

export const getTasks = async () => readTasks(await stored.get());

/** Rejects, changing nothing, if the browser refuses to store them. */
export async function setTasks(value: unknown) {
	const tasks = readTasks(value);
	await stored.set(tasks);
	tell(tasks);
}

/** Calls back on every change, here or in another tab, until the returned function is called. */
export function watchTasks(listener: (tasks: Task[]) => void) {
	if (!watching) {
		watching = true;
		stored.watch((value) => tell(readTasks(value)));
	}
	listeners.add(listener);
	return () => void listeners.delete(listener);
}
