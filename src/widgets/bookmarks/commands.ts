import { widgetState } from '@/core/widget-state.svelte';
import { openUrl } from '@/platform/navigate';
import { parseBookmarkInput } from './bookmark-input';
import * as actions from './actions';
import { inOrder } from './changes';
import config from './config';
import type { Card } from './model';

/*
 * The `/bookmarks:` commands only read what was typed and say what happened. What they do to the
 * bookmarks is in actions.ts, which the widget's grid uses as well.
 */

/**
 * The bookmark a typed name means: the label itself, or else the start of one, as long as one
 * bookmark fits. Capitals do not matter.
 */
function find(cards: Card[], typed: string, usage: string) {
	const name = typed.trim().toLowerCase();
	if (!name) throw new Error(`Say which bookmark: ${usage}`);
	const all = inOrder(cards);
	const exact = all.filter(({ bookmark }) => bookmark.label.toLowerCase() === name);
	const fits =
		exact.length > 0
			? exact
			: all.filter(({ bookmark }) => bookmark.label.toLowerCase().startsWith(name));
	if (fits.length === 0) throw new Error(`No bookmark called ${typed.trim()}`);
	if (fits.length > 1) {
		const names = fits.map(({ bookmark }) => bookmark.label).join(', ');
		throw new Error(`Which one: ${names}?`);
	}
	return fits[0]!;
}

/** `/bookmarks:add <url> [name]`: adds a bookmark at the end of the grid. */
export async function add(args: string) {
	const [url = '', ...rest] = args.trim().split(/\s+/);
	if (!url) throw new Error('Give an address: /bookmarks:add <url> [name]');
	const input = parseBookmarkInput({ url, label: rest.join(' ') });
	if (!input.ok) throw new Error(input.errors.url ?? input.errors.label ?? 'Not a bookmark');
	await actions.add(input.value);
	return `Added: ${input.value.label}`;
}

/** `/bookmarks:del <name>`: the action offers the undo. */
export async function del(args: string) {
	const { id } = find(widgetState(config).value.cards, args, '/bookmarks:del <name>');
	await actions.remove(id);
}

/** Only addresses a page may sensibly be sent to. */
const safe = (url: string) => /^(https?|mailto):/i.test(url);

/** `/bookmarks:open <name>`: goes to a bookmark in this tab. */
export async function open(args: string) {
	const { bookmark } = find(widgetState(config).value.cards, args, '/bookmarks:open <name>');
	if (!safe(bookmark.url))
		throw new Error(`Will not open ${bookmark.label}: it is not a web address`);
	openUrl(bookmark.url);
}
