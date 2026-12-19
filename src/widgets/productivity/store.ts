import { createQueue } from '@/core/queue';
import { localValue, storedValue } from '@/platform/storage';
import { readNotes, type Note } from './list';

/*
 * The notes are kept on this device: browsers sync only about 8 KB in a value, which is too little
 * for notes. Settings and the export carry them as before.
 */
const stored = localValue<Note[]>('productivityNotes');
const listeners = new Set<(notes: Note[]) => void>();
/** Changes wait for the one before, whether it came from the app or from a command. */
const queue = createQueue();

const tell = (notes: Note[]) => listeners.forEach((listener) => listener(notes));

/*
 * Before notes there was a to-do list, and beside it a single text, both synced. They are read when
 * nothing has been saved here yet, and left where they are: the tasks become a checklist, and the
 * text a note. The first change saves everything under the new key.
 */
const oldList = storedValue<unknown[]>('todoList');
const oldText = storedValue<string>('todoNotes');

export async function getNotes() {
	const saved = await stored.get();
	if (saved !== null) return readNotes(saved);
	const [list, text] = await Promise.all([oldList.get(), oldText.get()]);
	const old: unknown[] = Array.isArray(list) ? [...list] : [];
	if (typeof text === 'string' && text.trim())
		old.push({ id: 'oldnotes', kind: 'text', text: 'Notes', body: text });
	return readNotes(old);
}

/** Rejects, changing nothing, if the browser refuses to store them. */
export const setNotes = (value: unknown) =>
	queue(async () => {
		const notes = readNotes(value);
		await stored.set(notes);
		tell(notes);
	});

/**
 * Changes the notes one step at a time, each starting from what the last one saved. The change is
 * shown at once and taken back if it cannot be stored, when this rejects. Resolves to the notes as
 * they were and as they are.
 */
export const changeNotes = (change: (notes: Note[]) => Note[]) =>
	queue(async () => {
		const before = await getNotes();
		const after = readNotes(change(before));
		tell(after);
		try {
			await stored.set(after);
		} catch (error) {
			tell(before);
			throw error;
		}
		return { before, after };
	});

/** Calls back on every change here, until the returned function is called. */
export function watchNotes(listener: (notes: Note[]) => void) {
	listeners.add(listener);
	return () => void listeners.delete(listener);
}
