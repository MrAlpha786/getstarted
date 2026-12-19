import { toast } from 'svelte-sonner';
import { createQueue } from '@/core/queue';
import { widgetState } from '@/core/widget-state.svelte';
import type { BookmarkInput } from './bookmark-input';
import { addBookmark, changeBookmark, removeBookmark, restoreBookmark, setOrder } from './changes';
import config from './config';
import type { Bookmark, Card } from './model';

/*
 * What can be done to the bookmarks. The widget's grid and the `/bookmarks:` commands both do it
 * here, so that the two cannot differ: a delete is undoable, and failing to save is reported,
 * whichever way it was asked for. Every function rejects with an `Error` whose message is fit
 * to show.
 */

/** Changes wait for the one before, as each starts from the settings that one saved. */
const queue = createQueue();

const change = (edit: (cards: Card[]) => void) =>
	queue(async () => {
		const store = widgetState(config);
		const { cards } = store.copy();
		edit(cards);
		const error = await store.save({ cards });
		if (error) throw new Error(error);
	});

/** Adds a bookmark at the end of the grid. */
export const add = (value: BookmarkInput) => change((cards) => addBookmark(cards, value));

/** Changes the name and address of the bookmark with this key. */
export const edit = (key: string, value: BookmarkInput) =>
	change((cards) => changeBookmark(cards, key, value));

/** Puts the bookmarks in this order, as keys. */
export const move = (keys: string[]) => change((cards) => setOrder(cards, keys));

/**
 * Deletes a bookmark, and offers to take it back in a message. Resolves to the bookmark, or null
 * if it was not there.
 */
export async function remove(key: string): Promise<Bookmark | null> {
	const taken: { value: ReturnType<typeof removeBookmark> } = { value: null };
	await change((cards) => (taken.value = removeBookmark(cards, key)));
	const gone = taken.value;
	if (!gone) return null;
	toast(`Deleted ${gone.bookmark.label}`, {
		action: {
			label: 'Undo',
			onClick: () =>
				change((cards) => restoreBookmark(cards, gone)).catch((error: Error) =>
					toast.error(error.message)
				)
		}
	});
	return gone.bookmark;
}
