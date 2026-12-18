import { isObject, text, type Data } from '@/core/widget-config';
import { z } from '@/core/zod';
import { bookmarkSchema } from './model';

/*
 * Makes cards from any release, or from a hand-written file, fit the model.
 */

/** Keeps ids that are usable, and replaces missing or repeated ones, which would break lists. */
function uniqueIds<T extends { id: unknown }>(items: T[]): (T & { id: number })[] {
	const numbers = items.map((item) => (text(item.id) ? Number(item.id) : item.id));
	let next = Math.max(0, ...numbers.filter((id): id is number => Number.isFinite(id)));
	const used = new Set<number>();
	return items.map((item, index) => {
		let id = numbers[index] as number;
		if (!Number.isFinite(id) || used.has(id)) id = ++next;
		used.add(id);
		return { ...item, id };
	});
}

/** An address as close to the stored one as possible, or '' when there is nothing to open. */
function repairUrl(value: unknown) {
	const url = text(value).trim();
	// Anything that was accepted before is kept exactly as it is.
	if (z.url().safeParse(url).success) return url;
	const withScheme = `https://${url}`;
	return url && !/\s/.test(url) && z.url().safeParse(withScheme).success ? withScheme : '';
}

function nameFromUrl(url: string) {
	const host = URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : '';
	return host.split('.')[0] || url;
}

function repairBookmarks(value: unknown) {
	const items = Array.isArray(value) ? value : [];
	const kept = items.filter(isObject).flatMap((item) => {
		const url = repairUrl(item.url);
		return url
			? [{ id: item.id, url, label: text(item.label) || nameFromUrl(url), position: item.position }]
			: [];
	});
	return { bookmarks: uniqueIds(kept), dropped: items.length - kept.length };
}

/** `dropped` counts the bookmarks that had no usable address. */
export function repairCards(value: unknown) {
	let dropped = 0;
	const cards = (Array.isArray(value) ? (value as unknown[]) : [])
		.filter(isObject)
		.map((card: Data, index) => {
			const result = repairBookmarks(card.bookmarks);
			dropped += result.dropped;
			return {
				id: card.id,
				name: text(card.name) || `Card ${index + 1}`,
				bookmarks: result.bookmarks.map((b) => bookmarkSchema.parse(b))
			};
		});
	return { cards: uniqueIds(cards), dropped };
}
