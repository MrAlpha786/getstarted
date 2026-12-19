import { toast } from 'svelte-sonner';
import { changeNotes } from './store';
import { isTodo, MOST_ITEM, newId, newNote, TODO, type Item, type Kind, type Note } from './list';

/*
 * What can be done to the notes. The app's buttons and the `/productivity:` commands both do it
 * here, so that the two cannot differ: a delete can be undone, and failing to save is reported,
 * whichever way it was asked for. Every function rejects with an `Error` whose message is fit to
 * show.
 */

export const SAVE_FAILED = 'Could not save. There may be too much: delete some notes.';

const saved = <T>(change: Promise<T>) =>
	change.catch(() => {
		throw new Error(SAVE_FAILED);
	});

const touch = (note: Note, changes: Partial<Note>): Note => ({
	...note,
	...changes,
	updated: Date.now()
});

/** Adds a note, at the top, and resolves to it. */
export async function create(kind: Kind, title = '') {
	const note = newNote(kind, title);
	await saved(changeNotes((notes) => [note, ...notes]));
	return note;
}

/** Changes a note: its title, text, items or whether it is pinned. */
export async function update(id: string, changes: Partial<Omit<Note, 'id' | 'updated'>>) {
	await saved(
		changeNotes((notes) => notes.map((note) => (note.id === id ? touch(note, changes) : note)))
	);
}

/** Changes the items of a checklist, as it stands when it is this change's turn. */
export async function changeItems(id: string, change: (items: Item[]) => Item[]) {
	await saved(
		changeNotes((notes) =>
			notes.map((note) =>
				note.id === id && note.kind === 'list' ? touch(note, { items: change(note.items) }) : note
			)
		)
	);
}

/** Adds an item to a checklist. */
export const addItem = (id: string, text: string) =>
	changeItems(id, (items) => [
		...items,
		{ id: newId(), text: text.trim().slice(0, MOST_ITEM), done: false }
	]);

/** Adds an item to the checklist called To-do, starting it if there is none. */
export async function addTodo(text: string) {
	const item: Item = { id: newId(), text: text.trim().slice(0, MOST_ITEM), done: false };
	await saved(
		changeNotes((notes) => {
			const list = notes.find(isTodo);
			if (!list) return [{ ...newNote('list', TODO), items: [item] }, ...notes];
			return notes.map((note) =>
				note === list ? touch(note, { items: [...note.items, item] }) : note
			);
		})
	);
}

interface Removed {
	note: Note;
	index: number;
}

/** Puts removed notes back where they were, unless there are notes by those ids again. */
async function restoreNotes(removed: Removed[]) {
	try {
		await saved(
			changeNotes((notes) => {
				const next = [...notes];
				for (const { note, index } of removed) {
					if (!next.some((other) => other.id === note.id)) {
						next.splice(Math.min(index, next.length), 0, note);
					}
				}
				return next;
			})
		);
	} catch (error) {
		toast.error((error as Error).message);
	}
}

/** Deletes a note without a word, as when it was never written. */
export const discard = (id: string) =>
	saved(changeNotes((notes) => notes.filter((note) => note.id !== id)));

/** Deletes a note, and offers to take it back. Resolves to the note, or null if it was not there. */
export async function remove(id: string) {
	const { before } = await saved(changeNotes((notes) => notes.filter((note) => note.id !== id)));
	const index = before.findIndex((note) => note.id === id);
	const note = before[index];
	if (!note) return null;
	const title = note.title.trim();
	toast(title ? `Deleted ${title}` : 'Deleted note', {
		action: { label: 'Undo', onClick: () => restoreNotes([{ note, index }]) }
	});
	return note;
}

interface RemovedItem {
	item: Item;
	index: number;
}

async function restoreItems(id: string, removed: RemovedItem[]) {
	try {
		await changeItems(id, (items) => {
			const next = [...items];
			for (const { item, index } of removed) {
				if (!next.some((other) => other.id === item.id)) {
					next.splice(Math.min(index, next.length), 0, item);
				}
			}
			return next;
		});
	} catch (error) {
		toast.error((error as Error).message);
	}
}

/**
 * Deletes the items of a checklist that match, as it stands when it is their turn, and offers to
 * take them back. Resolves to what was deleted: nothing, and no message, when none matched.
 */
export async function removeItems(
	id: string,
	match: (item: Item) => boolean,
	message: (gone: Item[]) => string
) {
	const { before } = await saved(
		changeNotes((notes) =>
			notes.map((note) =>
				note.id === id && note.kind === 'list'
					? touch(note, { items: note.items.filter((item) => !match(item)) })
					: note
			)
		)
	);
	const list = before.find((note) => note.id === id);
	const removed = (list?.items ?? []).flatMap((item, index) =>
		match(item) ? [{ item, index }] : []
	);
	const gone = removed.map((entry) => entry.item);
	if (gone.length > 0) {
		toast(message(gone), { action: { label: 'Undo', onClick: () => restoreItems(id, removed) } });
	}
	return gone;
}

/** Deletes the ticked items of a checklist, with the same way back. Resolves to how many. */
export async function clearTicked(id: string) {
	const gone = await removeItems(
		id,
		(item) => item.done,
		(items) => `Cleared ${items.length} finished`
	);
	return gone.length;
}
