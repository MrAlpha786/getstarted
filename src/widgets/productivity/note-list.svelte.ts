import { onDestroy } from 'svelte';
import type { Note } from './list';
import { getNotes, watchNotes } from './store';

/**
 * The notes, kept up to date for as long as the component that asks for them is on the page. A
 * change made in another tab shows when this one is looked at again.
 */
export function useNotes() {
	let notes = $state.raw<Note[]>([]);
	let loaded = $state(false);

	const load = () =>
		getNotes().then((stored) => {
			notes = stored;
			loaded = true;
		});
	const onVisible = () => document.visibilityState === 'visible' && void load();

	onDestroy(watchNotes((next) => (notes = next)));
	void load();
	document.addEventListener('visibilitychange', onVisible);
	window.addEventListener('focus', onVisible);
	onDestroy(() => {
		document.removeEventListener('visibilitychange', onVisible);
		window.removeEventListener('focus', onVisible);
	});

	return {
		get notes() {
			return notes;
		},
		get loaded() {
			return loaded;
		}
	};
}
