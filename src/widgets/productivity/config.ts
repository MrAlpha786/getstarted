import { defineConfig, isObject } from '@/core/widget-config';
import { z } from '@/core/zod';
import { getNotes, setNotes } from './store';

// Every field falls back by itself, so that one bad value does not lose the rest.
const schema = z.object({
	title: z.string().max(40).catch('Notes')
});

export default defineConfig({
	id: 'productivity',
	// The to-do list this was, whose files an old export still holds.
	aliases: ['todo'],
	schema,
	defaults: schema.parse({}),
	read: (stored) => ({ config: schema.parse(stored) }),
	/*
	 * An export holds the notes as a list. The to-do list's export, a list of tasks or
	 * `{ tasks, notes }` with its one text, can be imported too: the tasks become a checklist, and
	 * the text a note.
	 */
	file: {
		get: async () => {
			const notes = await getNotes();
			return notes.length > 0 ? notes : null;
		},
		set: async (value) => {
			if (!isObject(value)) return setNotes(value);
			const tasks = Array.isArray(value.tasks) ? value.tasks : [];
			const text =
				typeof value.notes === 'string' && value.notes.trim()
					? [{ id: 'oldnotes', kind: 'text', text: 'Notes', body: value.notes }]
					: [];
			await setNotes([...tasks, ...text]);
		}
	}
});
