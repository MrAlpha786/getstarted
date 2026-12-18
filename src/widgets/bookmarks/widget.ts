import { defineWidget } from '@/features/grid/define';
import Bookmarks from './Bookmarks.svelte';
import Settings from './Settings.svelte';

/** Room for two rows of icons and the page dots, in pixels. */
const ICONS = 190;

export default defineWidget({
	id: 'bookmarks',
	name: 'Bookmarks',
	component: Bookmarks,
	settings: Settings,
	size: { minW: 4, maxW: 16, minH: 5, maxH: 14 },
	// Short screens have small cells, so the icons need more of them.
	place: ({ column, cell }) => ({
		...column,
		y: 9,
		h: cell.height > 0 ? Math.min(Math.max(Math.ceil(ICONS / cell.height), 5), 11) : 9
	}),
	order: 30
});
