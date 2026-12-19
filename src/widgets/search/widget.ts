import { defineWidget } from '@/features/grid/define';

export default defineWidget({
	id: 'search',
	name: 'Search',
	component: () => import('./Search.svelte'),
	settings: () => import('./Settings.svelte'),
	size: { minW: 4, maxW: 16, minH: 2, maxH: 3 },
	place: ({ column }) => ({ ...column, y: 6, h: 2 }),
	// Widgets add their commands to it, and go quiet when it is off.
	core: true,
	order: 20
});
