import { defineWidget } from '@/features/grid/define';
import Search from './Search.svelte';
import Settings from './Settings.svelte';

export default defineWidget({
	id: 'search',
	name: 'Search',
	component: Search,
	settings: Settings,
	size: { minW: 4, maxW: 16, minH: 2, maxH: 3 },
	place: ({ column }) => ({ ...column, y: 6, h: 2 }),
	order: 20
});
