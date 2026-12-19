import { z } from '@/core/zod';

/*
 * A note is text, or a checklist of items to tick. Both have a title, can be pinned, and remember
 * when they were last changed.
 */

export const MOST_TITLE = 200;
export const MOST_BODY = 20000;
export const MOST_ITEM = 500;
export const MOST_ITEMS = 200;

const itemSchema = z.object({
	id: z.string().min(1),
	text: z.string().max(MOST_ITEM).catch(''),
	done: z.boolean().catch(false)
});

export type Item = z.infer<typeof itemSchema>;

export const noteSchema = z
	.object({
		id: z.string().min(1),
		kind: z.enum(['text', 'list']).catch('text'),
		title: z.string().max(MOST_TITLE).catch(''),
		body: z.string().max(MOST_BODY).catch(''),
		items: z.array(itemSchema).max(MOST_ITEMS).catch([]),
		pinned: z.boolean().catch(false),
		/** Milliseconds since 1970. */
		updated: z.number().catch(0)
	})
	// What a kind has no use for is not kept.
	.transform((note) => ({
		...note,
		body: note.kind === 'text' ? note.body : '',
		items: note.kind === 'list' ? note.items : []
	}));

export type Note = z.infer<typeof noteSchema>;
export type Kind = Note['kind'];

/** Short, as there are many of them. */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export function newNote(kind: Kind, title = '', now = Date.now()): Note {
	return { id: newId(), kind, title, body: '', items: [], pinned: false, updated: now };
}

/** What the commands add to: the checklist with this title, which they start if there is none. */
export const TODO = 'To-do';
export const isTodo = (note: Note) =>
	note.kind === 'list' && note.title.trim().toLowerCase() === TODO.toLowerCase();

/**
 * What a flat to-do list and its single text were before notes: each run of tasks becomes a
 * checklist, titled by the heading before it, and each text a note.
 */
function fromFlat(flat: unknown[]): Note[] {
	const notes: Note[] = [];
	let list: Note | undefined;
	let title = '';
	for (const entry of flat) {
		const old = (typeof entry === 'object' && entry ? entry : {}) as Record<string, unknown>;
		const text = typeof old.text === 'string' ? old.text.trim() : '';
		const id = typeof old.id === 'string' && old.id ? old.id : newId();
		if (!text) continue;
		if (old.kind === 'heading') {
			list = undefined;
			title = text;
		} else if (old.kind === 'text') {
			notes.push({
				...newNote('text', text),
				id,
				body: typeof old.body === 'string' ? old.body : ''
			});
			list = undefined;
		} else {
			if (!list) {
				list = { ...newNote('list', title || TODO), id };
				title = '';
				notes.push(list);
			}
			list.items.push({ id, text, done: old.done === true });
		}
	}
	return notes;
}

/** Keeps every note that can be read, from storage or from a file, old forms included. */
export function readNotes(value: unknown): Note[] {
	const all = Array.isArray(value) ? (value as unknown[]) : [];
	const flat = all.some(
		(entry) => typeof entry === 'object' && entry && !('title' in entry) && 'text' in entry
	);
	const seen = new Set<string>();
	return (flat ? fromFlat(all) : all).flatMap((entry) => {
		const note = noteSchema.safeParse(entry);
		if (!note.success || seen.has(note.data.id)) return [];
		seen.add(note.data.id);
		return [note.data];
	});
}

/** Pinned first, then the latest changed first. */
export const arranged = (notes: Note[]) =>
	[...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated);

export const titleOf = (note: Note) =>
	note.title.trim() || (note.kind === 'list' ? 'New checklist' : 'New note');

/** Notes with every word of the query in the title or the text, as the list shows them. */
export function findNotes(notes: Note[], query: string) {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	const shown = arranged(notes);
	if (words.length === 0) return shown;
	return shown.filter((note) => {
		const text = [note.title, note.body, ...note.items.map((item) => item.text)]
			.join('\n')
			.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}

export const progress = (note: Note) => ({
	done: note.items.filter((item) => item.done).length,
	total: note.items.length
});

/** The line under a title: the start of the text, or how far the checklist is. */
export function summary(note: Note) {
	if (note.kind === 'text') {
		return note.body.replace(/\s+/g, ' ').trim() || 'No text';
	}
	const { done, total } = progress(note);
	if (total === 0) return 'Empty checklist';
	return done === total ? `All ${total} done` : `${done} of ${total} done`;
}

/** A moment, as a person says it: the time today, else the day. */
export function when(time: number, now = new Date()) {
	if (!time) return '';
	const date = new Date(time);
	const sameDay = date.toDateString() === now.toDateString();
	if (sameDay) return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
	const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
	if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
	return date.toLocaleDateString(undefined, {
		day: 'numeric',
		month: 'short',
		year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
	});
}
