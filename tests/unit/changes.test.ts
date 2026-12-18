import { describe, expect, it } from 'vitest';
import {
	addBookmark,
	inOrder,
	removeBookmark,
	restoreBookmark,
	setOrder
} from '@/widgets/bookmarks/changes';
import config from '@/widgets/bookmarks/config';

const cards = () => structuredClone(config.defaults.cards);
const labels = (list: ReturnType<typeof cards>) => inOrder(list).map((e) => e.bookmark.label);

describe('the single grid over the stored cards', () => {
	it('shows cards one after another until an order is set', () => {
		expect(labels(cards()).slice(4, 6)).toEqual(['mega', 'github']);
	});

	it('keeps any order without moving bookmarks between cards', () => {
		const list = cards();
		const keys = inOrder(list).map((e) => e.id);
		setOrder(list, [...keys].reverse());
		expect(labels(list)).toEqual(labels(cards()).reverse());
		expect(list.map((card) => card.bookmarks.length)).toEqual(
			cards().map((card) => card.bookmarks.length)
		);
	});

	it('adds at the end, and puts a removed bookmark back where it was', () => {
		const list = cards();
		addBookmark(list, { label: 'new', url: 'https://example.com' });
		expect(labels(list).at(-1)).toBe('new');

		const before = labels(list);
		const removed = removeBookmark(list, inOrder(list)[2]!.id)!;
		expect(labels(list)).not.toContain(removed.bookmark.label);
		restoreBookmark(list, removed);
		expect(labels(list)).toEqual(before);
	});
});
