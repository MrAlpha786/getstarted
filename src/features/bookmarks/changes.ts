import type { Card } from '@/core/schema';
import type { BookmarkInput } from './bookmark-input';

/*
 * The page shows one grid, while the settings keep bookmarks in cards, as every version has.
 * The order of the grid is stored as each bookmark's `position`, so no card is rearranged.
 */

/** Unique across cards: a bookmark's own id is only unique within its card. */
const keyOf = (card: number, id: number) => `${card}:${id}`;

export function inOrder(cards: Card[]) {
	return cards
		.flatMap((card, c) =>
			card.bookmarks.map((bookmark) => ({ id: keyOf(c, bookmark.id), bookmark }))
		)
		.sort((a, b) => (a.bookmark.position ?? Infinity) - (b.bookmark.position ?? Infinity) || 0);
}

export function setOrder(cards: Card[], keys: string[]) {
	for (const { id, bookmark } of inOrder(cards)) bookmark.position = keys.indexOf(id);
}

function find(cards: Card[], key: string) {
	const [c, id] = key.split(':').map(Number);
	const bookmarks = cards[c!]?.bookmarks ?? [];
	const index = bookmarks.findIndex((bookmark) => bookmark.id === id);
	return index < 0 ? null : { card: c!, index, bookmarks };
}

/** New bookmarks go to the end of the grid. */
export function addBookmark(cards: Card[], value: BookmarkInput) {
	if (cards.length === 0) cards.push({ id: 0, name: 'General', bookmarks: [] });
	const keys = inOrder(cards).map((entry) => entry.id);
	const card = cards.length - 1;
	const id = Math.max(-1, ...cards[card]!.bookmarks.map((bookmark) => bookmark.id)) + 1;
	cards[card]!.bookmarks.push({ id, ...value });
	setOrder(cards, [...keys, keyOf(card, id)]);
}

export function changeBookmark(cards: Card[], key: string, value: BookmarkInput) {
	const found = find(cards, key);
	if (found) Object.assign(found.bookmarks[found.index]!, value);
}

/** Returns what is needed to put the bookmark back. */
export function removeBookmark(cards: Card[], key: string) {
	const found = find(cards, key);
	if (!found) return null;
	const [bookmark] = found.bookmarks.splice(found.index, 1);
	return { card: found.card, index: found.index, bookmark: bookmark! };
}

export function restoreBookmark(
	cards: Card[],
	removed: NonNullable<ReturnType<typeof removeBookmark>>
) {
	cards[removed.card]?.bookmarks.splice(removed.index, 0, removed.bookmark);
}
