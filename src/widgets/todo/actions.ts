import { toast } from 'svelte-sonner';
import { widgetState } from '@/core/widget-state.svelte';
import config from './config';
import { addTask, changeTask, reorder, type Task } from './list';
import { changeTasks } from './store';

/*
 * What can be done to the list. The widget's buttons and the `/todo:` commands both do it here, so
 * that the two cannot differ: a delete is undoable, and failing to save is reported, whichever way
 * it was asked for. Every function rejects with an `Error` whose message is fit to show.
 */

export const SAVE_FAILED = 'Could not save. The list may be full: clear some finished tasks.';

const saved = <T>(change: Promise<T>) =>
	change.catch(() => {
		throw new Error(SAVE_FAILED);
	});

/** Adds a task where the widget's settings say. */
export async function add(text: string) {
	await saved(changeTasks((tasks) => addTask(tasks, text, widgetState(config).value.addAtTop)));
}

/** Changes a task: its text, due date, whether it is finished or starred. */
export async function update(id: string, changes: Partial<Task>) {
	await saved(changeTasks((tasks) => changeTask(tasks, id, changes)));
}

/** Puts the tasks named in this order, in the places they held. */
export async function move(ids: string[]) {
	await saved(changeTasks((tasks) => reorder(tasks, ids)));
}

interface Removed {
	task: Task;
	index: number;
}

/** Puts removed tasks back where they were, unless the list has them again. */
async function restore(removed: Removed[]) {
	try {
		await saved(
			changeTasks((tasks) => {
				const next = [...tasks];
				for (const { task, index } of removed) {
					if (!next.some((other) => other.id === task.id)) {
						next.splice(Math.min(index, next.length), 0, task);
					}
				}
				return next;
			})
		);
	} catch (error) {
		toast.error((error as Error).message);
	}
}

/**
 * Deletes the tasks that match, as the list stands when it is their turn, and offers to take it
 * back in a message. Resolves to what was deleted: nothing, and no message, when none matched.
 */
async function removeWhere(match: (task: Task) => boolean, message: (gone: Task[]) => string) {
	const { before } = await saved(changeTasks((tasks) => tasks.filter((task) => !match(task))));
	const removed = before.flatMap((task, index) => (match(task) ? [{ task, index }] : []));
	const gone = removed.map((item) => item.task);
	if (gone.length > 0) {
		toast(message(gone), { action: { label: 'Undo', onClick: () => restore(removed) } });
	}
	return gone;
}

/** Deletes a task, and offers to take it back. Resolves to the task, or null if it was not there. */
export async function remove(id: string) {
	const [gone] = await removeWhere(
		(task) => task.id === id,
		([task]) => `Deleted ${task!.text}`
	);
	return gone ?? null;
}

/** Deletes every finished task, with the same way back. Resolves to how many there were. */
export async function clearFinished() {
	const gone = await removeWhere(
		(task) => task.done,
		(tasks) => `Cleared ${tasks.length} finished`
	);
	return gone.length;
}
